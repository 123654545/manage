/**
 * DeepSeek AI分析策略
 * 使用DeepSeek API进行智能合同分析
 */

import axios from 'axios'
import { AnalysisStrategy, ANALYSIS_RESULT_TEMPLATE } from './AnalysisStrategy.js'
import dotenv from 'dotenv'

dotenv.config()

/**
 * DeepSeek API分析策略
 */
export class DeepSeekStrategy extends AnalysisStrategy {
  constructor(config = {}) {
    super({
      baseURL: process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/v1',
      apiKey: process.env.DEEPSEEK_API_KEY,
      model: 'deepseek-chat',
      maxTokens: 4000,
      temperature: 0.3,
      timeout: 30000,
      maxRetries: 3,
      retryDelay: 1000,
      ...config
    })

    this.client = null
    this.initializeClient()
  }

  /**
   * 初始化HTTP客户端
   */
  initializeClient() {
    if (!this.config.apiKey) {
      this.log('warn', 'DeepSeek API Key未配置')
      return
    }

    this.client = axios.create({
      baseURL: this.config.baseURL,
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: this.config.timeout,
      maxRetries: this.config.maxRetries,
      retryDelay: this.config.retryDelay
    })

    // 请求拦截器
    this.client.interceptors.request.use(
      (config) => {
        this.log('info', '发送API请求', {
          method: config.method?.toUpperCase(),
          url: config.url,
          model: config.data?.model
        })
        return config
      },
      (error) => {
        this.log('error', '请求配置错误', { error: error.message })
        return Promise.reject(error)
      }
    )

    // 响应拦截器
    this.client.interceptors.response.use(
      (response) => {
        this.log('info', 'API请求成功', {
          status: response.status,
          duration: response.headers['x-response-time'] || 'unknown'
        })
        return response
      },
      (error) => {
        this.log('error', 'API请求失败', {
          status: error.response?.status,
          message: error.message,
          code: error.code
        })
        return Promise.reject(error)
      }
    )
  }

  /**
   * 检查策略是否可用
   */
  async isAvailable() {
    if (!this.client) {
      return false
    }

    try {
      // 简单的健康检查
      const response = await this.client.get('/models', { timeout: 5000 })
      return response.status === 200
    } catch (error) {
      this.log('warn', '健康检查失败', { error: error.message })
      return false
    }
  }

  /**
   * 执行分析
   */
  async analyze(params) {
    const { text, title, options = {}, context = {} } = params
    const startTime = Date.now()

    try {
      if (!this.client) {
        throw new Error('DeepSeek客户端未初始化')
      }

      // 构建分析提示
      const prompt = this.buildAnalysisPrompt(text, title, options)
      
      // 调用API
      const response = await this.callAPI(prompt)
      
      // 解析响应
      const analysisResult = this.parseResponse(response)
      
      // 计算处理时间
      const processingTime = Date.now() - startTime
      
      return {
        ...ANALYSIS_RESULT_TEMPLATE,
        data: analysisResult,
        metadata: {
          strategy: this.name,
          version: this.getVersion(),
          confidence: this.calculateConfidence(analysisResult),
          processing_time: processingTime,
          timestamp: new Date().toISOString(),
          api_usage: {
            model: this.config.model,
            prompt_tokens: response.usage?.prompt_tokens || 0,
            completion_tokens: response.usage?.completion_tokens || 0,
            total_tokens: response.usage?.total_tokens || 0
          }
        }
      }

    } catch (error) {
      this.log('error', '分析失败', {
        error: error.message,
        contractId: context.contractId,
        processingTime: Date.now() - startTime
      })
      
      return this.formatError(error)
    }
  }

  /**
   * 构建分析提示
   */
  buildAnalysisPrompt(text, title, options = {}) {
    const analysisTypes = options.analysisTypes || ['key_terms', 'risk_points', 'key_dates']
    const detailLevel = options.detailLevel || 'comprehensive'
    
    const prompt = `你是一名专业的合同分析师，请仔细分析以下${title ? `合同《${title}》` : '合同'}：

合同文本：
"""
${text}
"""

请按照以下JSON格式返回分析结果：
{
  "key_terms": [
    {
      "term": "条款名称",
      "value": "具体值",
      "confidence": 0.9,
      "context": "相关上下文"
    }
  ],
  "risk_points": [
    {
      "risk": "风险类型",
      "description": "详细描述",
      "level": "high|medium|low",
      "suggestion": "建议措施",
      "confidence": 0.85,
      "related_clause": "相关条款",
      "legal_basis": "法律依据",
      "impact_level": "轻微|一般|严重|非常严重"
    }
  ],
  "key_dates": [
    {
      "date_type": "日期类型",
      "date_value": "YYYY-MM-DD",
      "description": "描述",
      "importance": "high|medium|low"
    }
  ],
  "summary": {
    "contract_type": "合同类型",
    "main_obligations": "主要义务",
    "special_terms": "特殊条款",
    "compliance_notes": "合规建议"
  }
}

分析要求：
1. ${analysisTypes.includes('key_terms') ? '提取关键条款信息（甲方、乙方、金额、期限等）' : '忽略关键条款提取'}
2. ${analysisTypes.includes('risk_points') ? '识别法律风险点并提供专业建议' : '忽略风险分析'}
3. ${analysisTypes.includes('key_dates') ? '提取重要日期信息' : '忽略日期提取'}
4. 分析深度：${detailLevel === 'comprehensive' ? '全面详细' : detailLevel === 'standard' ? '标准分析' : '简要分析'}
5. 确保返回的是有效JSON格式
6. 所有数值类型的confidence应为0-1之间的数值
7. risk等级只能是high/medium/low之一
8. impact_level只能是轻微/一般/严重/非常严重之一

请开始分析：`

    return prompt
  }

  /**
   * 调用DeepSeek API
   */
  async callAPI(prompt) {
    const requestData = {
      model: this.config.model,
      messages: [
        {
          role: 'system',
          content: '你是一名专业的合同分析师，具有丰富的法律知识和商业分析经验。请始终以JSON格式返回分析结果，确保数据格式正确。'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: this.config.maxTokens,
      temperature: this.config.temperature,
      stream: false
    }

    let attempt = 0
    while (attempt < this.config.maxRetries) {
      try {
        const response = await this.client.post('/chat/completions', requestData)
        return response.data
      } catch (error) {
        attempt++
        
        if (attempt >= this.config.maxRetries) {
          throw error
        }
        
        // 指数退避重试
        const delay = this.config.retryDelay * Math.pow(2, attempt - 1)
        this.log('warn', `API调用失败，${delay}ms后重试`, {
          attempt,
          maxRetries: this.config.maxRetries,
          error: error.message
        })
        
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }

  /**
   * 解析API响应
   */
  parseResponse(response) {
    try {
      const content = response.choices?.[0]?.message?.content
      if (!content) {
        throw new Error('API响应内容为空')
      }

      // 尝试解析JSON
      let parsedContent
      try {
        parsedContent = JSON.parse(content)
      } catch (parseError) {
        // 如果直接解析失败，尝试提取JSON部分
        const jsonMatch = content.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          parsedContent = JSON.parse(jsonMatch[0])
        } else {
          throw new Error(`无法解析响应内容为JSON: ${content.substring(0, 200)}...`)
        }
      }

      // 验证和清理数据
      return this.validateAndCleanResult(parsedContent)

    } catch (error) {
      this.log('error', '响应解析失败', { error: error.message })
      throw new Error(`分析结果解析失败: ${error.message}`)
    }
  }

  /**
   * 验证和清理分析结果
   */
  validateAndCleanResult(result) {
    const cleaned = {
      key_terms: [],
      risk_points: [],
      key_dates: [],
      summary: {}
    }

    // 处理关键条款
    if (Array.isArray(result.key_terms)) {
      cleaned.key_terms = result.key_terms
        .filter(term => term.term && term.value)
        .map(term => ({
          term: String(term.term || ''),
          value: String(term.value || ''),
          confidence: Math.max(0, Math.min(1, Number(term.confidence) || 0.5)),
          context: String(term.context || '')
        }))
    }

    // 处理风险点
    if (Array.isArray(result.risk_points)) {
      cleaned.risk_points = result.risk_points
        .filter(risk => risk.risk && risk.description)
        .map(risk => ({
          risk: String(risk.risk || ''),
          description: String(risk.description || ''),
          level: ['high', 'medium', 'low'].includes(risk.level) ? risk.level : 'medium',
          suggestion: String(risk.suggestion || ''),
          confidence: Math.max(0, Math.min(1, Number(risk.confidence) || 0.5)),
          related_clause: String(risk.related_clause || ''),
          legal_basis: String(risk.legal_basis || ''),
          impact_level: ['轻微', '一般', '严重', '非常严重'].includes(risk.impact_level) 
            ? risk.impact_level 
            : '一般'
        }))
    }

    // 处理关键日期
    if (Array.isArray(result.key_dates)) {
      cleaned.key_dates = result.key_dates
        .filter(date => date.date_type && date.date_value)
        .map(date => ({
          date_type: String(date.date_type || ''),
          date_value: String(date.date_value || ''),
          description: String(date.description || ''),
          importance: ['high', 'medium', 'low'].includes(date.importance) ? date.importance : 'medium'
        }))
    }

    // 处理摘要
    if (result.summary && typeof result.summary === 'object') {
      cleaned.summary = {
        contract_type: String(result.summary.contract_type || ''),
        main_obligations: String(result.summary.main_obligations || ''),
        special_terms: String(result.summary.special_terms || ''),
        compliance_notes: String(result.summary.compliance_notes || '')
      }
    }

    return cleaned
  }

  /**
   * 计算分析置信度
   */
  calculateConfidence(result) {
    if (!result) return 0.5

    const termConfidence = result.key_terms?.length > 0 
      ? result.key_terms.reduce((sum, term) => sum + (term.confidence || 0.5), 0) / result.key_terms.length 
      : 0.5

    const riskConfidence = result.risk_points?.length > 0
      ? result.risk_points.reduce((sum, risk) => sum + (risk.confidence || 0.5), 0) / result.risk_points.length
      : 0.5

    // 综合置信度
    const overallConfidence = (termConfidence + riskConfidence) / 2
    return Math.round(overallConfidence * 100) / 100
  }

  /**
   * 获取策略描述
   */
  getDescription() {
    return 'DeepSeek AI智能合同分析策略，基于大语言模型提供专业的合同分析服务'
  }

  /**
   * 获取策略版本
   */
  getVersion() {
    return '2.0.0'
  }

  /**
   * 获取策略能力
   */
  getCapabilities() {
    return [
      'key_terms_extraction',
      'risk_analysis', 
      'date_extraction',
      'legal_compliance',
      'contract_classification',
      'semantic_understanding'
    ]
  }
}