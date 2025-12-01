/**
 * 模拟分析策略
 * 提供基于规则的合同分析，用于降级和测试场景
 */

import { AnalysisStrategy, ANALYSIS_RESULT_TEMPLATE } from './AnalysisStrategy.js'

/**
 * 模拟分析策略
 */
export class SimulationStrategy extends AnalysisStrategy {
  constructor(config = {}) {
    super({
      responseTime: 1000,
      realism: 0.85,
      includeErrors: false,
      errorRate: 0.05,
      ...config
    })

    // 模拟规则
    this.patterns = {
      // 关键条款模式
      keyTerms: [
        { regex: /甲方|party a/gi, term: '甲方', confidence: 0.9 },
        { regex: /乙方|party b/gi, term: '乙方', confidence: 0.9 },
        { regex: /[\d,]+万|[\d,]+元|USD\s*[\d,]+|\$[\d,]+/gi, term: '合同金额', confidence: 0.85 },
        { regex: /(\d{1,2})个月|(\d{1,2})年/gi, term: '服务期限', confidence: 0.8 },
        { regex: /(\d{4}[-年]\d{1,2}[-月]\d{1,2}[日]?)/g, term: '签订日期', confidence: 0.95 },
        { regex: /保密|confidential/gi, term: '保密条款', confidence: 0.85 },
        { regex: /违约|penalty|breach/gi, term: '违约责任', confidence: 0.9 },
        { regex: /不可抗力|force majeure/gi, term: '不可抗力', confidence: 0.85 },
        { regex: /仲裁|arbitration|管辖/gi, term: '争议解决', confidence: 0.85 },
        { regex: /自动续约|auto.renew/gi, term: '自动续约', confidence: 0.9 }
      ],

      // 风险模式
      risks: [
        { 
          regex: /自动续约|auto.renew/gi,
          risk: '自动续约风险',
          description: '合同包含自动续约条款，如果不主动取消将在到期后自动延续，可能导致不必要的合同义务延续',
          level: 'medium',
          suggestion: '建议在合同到期前30-60天发送书面通知明确表示不续约，并保留发送凭证。同时可以在合同谈判时要求取消自动续约条款或缩短通知期限。',
          legal_basis: '《合同法》第46条规定，当事人对合同期限约定不明确的，视为不定期合同',
          impact_level: '一般',
          confidence: 0.8
        },
        {
          regex: /违约金.*?(\d+)%|penalty.*?(\d+)%/gi,
          risk: '高额违约金',
          description: '合同约定的违约金比例过高，超过合理范围，可能造成过大经济负担',
          level: 'high',
          suggestion: '建议协商降低违约金比例至合同总金额的20%以内，或设置违约金上限。如无法修改，应严格履行合同义务避免违约。',
          legal_basis: '《合同法》第114条规定，约定的违约金过分高于造成的损失的，当事人可以请求人民法院予以适当减少',
          impact_level: '严重',
          confidence: 0.85
        },
        {
          regex: /独家|exclusive/gi,
          risk: '独家限制',
          description: '合同包含独家合作条款，限制与其他竞争对手或供应商的合作，可能影响业务灵活性和发展机会',
          level: 'medium',
          suggestion: '评估独家限制的必要性，争取缩短独家期限或设置例外情况。考虑在合同中明确独家范围的具体界限，避免过度限制。',
          legal_basis: '《反垄断法》第17条规定禁止具有市场支配地位的经营者没有正当理由搭售商品或限定交易相对人只能与其进行交易',
          impact_level: '一般',
          confidence: 0.75
        },
        {
          regex: /保证金|押金|deposit/gi,
          risk: '保证金风险',
          description: '合同涉及保证金或押金支付，存在资金被长期占用或无法按时退还的风险',
          level: 'high',
          suggestion: '明确保证金金额、退还条件和时限，要求约定利息或违约金条款，定期检查保证金状态。',
          legal_basis: '《民法典》合同编关于定金和保证金的规定',
          impact_level: '严重',
          confidence: 0.8
        },
        {
          regex: /管辖.*?远|管辖.*?异|arbitration.*?foreign/gi,
          risk: '争议解决不便',
          description: '合同约定的管辖法院或仲裁机构距离较远，可能增加维权成本和时间',
          level: 'medium',
          suggestion: '争取约定在合同履行地或当事人一方所在地的法院管辖，或选择便捷的仲裁机构。',
          legal_basis: '《民事诉讼法》关于地域管辖的规定',
          impact_level: '轻微',
          confidence: 0.7
        }
      ]
    }
  }

  /**
   * 执行模拟分析
   */
  async analyze(params) {
    const { text, title, options = {}, context = {} } = params
    const startTime = Date.now()

    try {
      // 模拟处理时间
      await this.simulateDelay()

      // 随机错误模拟
      if (this.config.includeErrors && Math.random() < this.config.errorRate) {
        throw new Error('模拟分析失败')
      }

      // 执行分析
      const analysisResult = await this.performAnalysis(text, title, options)
      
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
          simulation: {
            realism: this.config.realism,
            patterns_matched: this.countMatchedPatterns(text),
            processing_algorithm: 'rule_based_v2.0'
          }
        }
      }

    } catch (error) {
      this.log('error', '模拟分析失败', {
        error: error.message,
        contractId: context.contractId,
        processingTime: Date.now() - startTime
      })
      
      return this.formatError(error)
    }
  }

  /**
   * 模拟处理延迟
   */
  async simulateDelay() {
    // 基础延迟 + 随机变化
    const baseDelay = this.config.responseTime
    const variation = baseDelay * 0.3 * (Math.random() - 0.5)
    const delay = Math.max(100, baseDelay + variation)
    
    return new Promise(resolve => setTimeout(resolve, delay))
  }

  /**
   * 执行实际分析
   */
  async performAnalysis(text, title, options) {
    const result = {
      key_terms: [],
      risk_points: [],
      key_dates: [],
      summary: {}
    }

    // 提取关键条款
    result.key_terms = this.extractKeyTerms(text)
    
    // 识别风险点
    result.risk_points = this.identifyRiskPoints(text)
    
    // 提取日期
    result.key_dates = this.extractKeyDates(text)
    
    // 生成摘要
    result.summary = this.generateSummary(text, title)

    return result
  }

  /**
   * 提取关键条款
   */
  extractKeyTerms(text) {
    const keyTerms = []
    const extractedValues = new Set()

    for (const pattern of this.patterns.keyTerms) {
      const matches = text.match(pattern.regex)
      if (matches) {
        let value = ''
        
        switch (pattern.term) {
          case '合同金额':
            // 提取金额数值
            const amountMatch = matches[0].match(/[\d,]+(?:万|元|USD|\$)/gi)
            value = amountMatch ? amountMatch[0] : '金额待确认'
            break
            
          case '服务期限':
            // 提取期限数值
            const termMatch = matches[0].match(/(\d{1,2})(?:个月|年)/)
            value = termMatch ? `${termMatch[1]}${matches[0].includes('年') ? '年' : '个月'}` : '期限待确认'
            break
            
          case '签订日期':
            // 使用找到的日期
            value = matches[0].replace(/[年月日]/g, '-').replace(/-$/, '')
            break
            
          default:
            value = `${pattern.term}待确认`
        }

        // 避免重复
        if (!extractedValues.has(value)) {
          extractedValues.add(value)
          
          keyTerms.push({
            term: pattern.term,
            value: value,
            confidence: this.adjustConfidence(pattern.confidence, value),
            context: this.extractContext(text, matches[0])
          })
        }
      }
    }

    return keyTerms
  }

  /**
   * 识别风险点
   */
  identifyRiskPoints(text) {
    const riskPoints = []

    for (const pattern of this.patterns.risks) {
      const matches = text.match(pattern.regex)
      if (matches) {
        // 添加随机变化以增加真实感
        const confidenceVariation = (Math.random() - 0.5) * 0.2
        const adjustedConfidence = Math.max(0.3, Math.min(1.0, pattern.confidence + confidenceVariation))
        
        riskPoints.push({
          risk: pattern.risk,
          description: pattern.description,
          level: pattern.level,
          suggestion: pattern.suggestion,
          confidence: Math.round(adjustedConfidence * 100) / 100,
          related_clause: this.extractRelatedClause(text, matches[0]),
          legal_basis: pattern.legal_basis,
          impact_level: pattern.impact_level
        })
      }
    }

    // 如果没有风险，添加一个默认的轻微风险
    if (riskPoints.length === 0 && this.config.realism > 0.7) {
      riskPoints.push({
        risk: '条款完整性',
        description: '合同条款相对简单，建议进一步明确各方权利义务关系',
        level: 'low',
        suggestion: '建议在合同中增加更详细的执行标准和验收条款，确保各方权责清晰',
        confidence: 0.6,
        related_clause: '整体合同条款',
        legal_basis: '《合同法》第12条：合同的内容由当事人约定',
        impact_level: '轻微'
      })
    }

    return riskPoints
  }

  /**
   * 提取关键日期
   */
  extractKeyDates(text) {
    const keyDates = []
    const dateRegex = /(\d{4}[-年]\d{1,2}[-月]\d{1,2}[日]?|\d{1,2}\/\d{1,2}\/\d{4})/g
    const matches = text.match(dateRegex) || []
    const uniqueDates = [...new Set(matches)]

    uniqueDates.forEach((date, index) => {
      const normalizedDate = date.replace(/[年月日]/g, '-').replace(/-+/g, '-').replace(/-$/, '')
      
      let dateType = '重要日期'
      if (index === 0) dateType = '签订日期'
      else if (index === uniqueDates.length - 1) dateType = '到期日期'
      else if (text.includes('生效') && date.includes(text.substring(0, 100).split(date)[1]?.substring(0, 20) || '')) {
        dateType = '生效日期'
      }
      
      keyDates.push({
        date_type: dateType,
        date_value: normalizedDate,
        description: `${dateType}：${date}`,
        importance: ['签订日期', '生效日期', '到期日期'].includes(dateType) ? 'high' : 'medium'
      })
    })

    return keyDates
  }

  /**
   * 生成合同摘要
   */
  generateSummary(text, title) {
    const wordCount = text.length
    
    // 判断合同类型
    let contractType = '通用合同'
    if (text.includes('服务')) contractType = '服务合同'
    else if (text.includes('采购') || text.includes('买卖')) contractType = '采购合同'
    else if (text.includes('租赁')) contractType = '租赁合同'
    else if (text.includes('技术') || text.includes('开发')) contractType = '技术服务合同'
    
    return {
      contract_type: contractType,
      main_obligations: this.inferObligations(text),
      special_terms: this.identifySpecialTerms(text),
      compliance_notes: `合同共${wordCount}字，建议咨询专业法律人士进行最终审核`
    }
  }

  /**
   * 推断主要义务
   */
  inferObligations(text) {
    if (text.includes('提供服务')) return '提供约定的服务并收取相应费用'
    if (text.includes('货物')) return '交付符合质量要求的货物并支付价款'
    if (text.includes('技术')) return '提供技术方案并确保实施效果'
    return '按照合同约定履行各自义务'
  }

  /**
   * 识别特殊条款
   */
  identifySpecialTerms(text) {
    const terms = []
    if (text.includes('保密')) terms.push('包含保密条款')
    if (text.includes('独家')) terms.push('包含独家合作条款')
    if (text.includes('仲裁')) terms.push('约定仲裁解决争议')
    if (text.includes('自动续约')) terms.push('包含自动续约机制')
    
    return terms.length > 0 ? terms.join('；') : '标准商业条款'
  }

  /**
   * 提取上下文
   */
  extractContext(text, match) {
    const index = text.indexOf(match)
    const start = Math.max(0, index - 50)
    const end = Math.min(text.length, index + match.length + 50)
    return text.substring(start, end).replace(/\s+/g, ' ')
  }

  /**
   * 提取相关条款
   */
  extractRelatedClause(text, match) {
    const context = this.extractContext(text, match)
    const sentences = context.split(/[。；]/)
    return sentences.find(sentence => sentence.includes(match))?.trim() || '相关条款'
  }

  /**
   * 调整置信度
   */
  adjustConfidence(baseConfidence, value) {
    let adjustment = 0
    
    // 如果值看起来不确定，降低置信度
    if (value.includes('待确认')) adjustment -= 0.2
    
    // 应用真实感配置
    const realismFactor = (this.config.realism + Math.random() * 0.2 - 0.1)
    
    return Math.max(0.3, Math.min(1.0, baseConfidence + adjustment) * realismFactor)
  }

  /**
   * 计算匹配的模式数量
   */
  countMatchedPatterns(text) {
    let count = 0
    
    for (const pattern of this.patterns.keyTerms) {
      if (pattern.regex.test(text)) count++
    }
    
    for (const pattern of this.patterns.risks) {
      if (pattern.regex.test(text)) count++
    }
    
    return count
  }

  /**
   * 计算分析置信度
   */
  calculateConfidence(result) {
    if (!result) return 0.5

    const termConfidence = result.key_terms?.length > 0 
      ? result.key_terms.reduce((sum, term) => sum + (term.confidence || 0.5), 0) / result.key_terms.length 
      : 0.4

    const riskConfidence = result.risk_points?.length > 0
      ? result.risk_points.reduce((sum, risk) => sum + (risk.confidence || 0.5), 0) / result.risk_points.length
      : 0.4

    // 应用真实感配置
    const baseConfidence = (termConfidence + riskConfidence) / 2
    return Math.round(baseConfidence * this.config.realism * 100) / 100
  }

  /**
   * 获取策略描述
   */
  getDescription() {
    return `模拟分析策略，基于规则引擎提供快速的合同分析，真实度: ${this.config.realism}`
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
      'pattern_matching',
      'rule_based_analysis',
      'fast_processing'
    ]
  }
}