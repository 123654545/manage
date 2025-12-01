/**
 * AI分析核心服务
 * 提供合同文本分析和结果处理的核心功能
 */

import { EventEmitter } from 'events'
import { AnalysisStrategy } from './strategies/AnalysisStrategy.js'
import { DeepSeekStrategy } from './strategies/DeepSeekStrategy.js'
import { SimulationStrategy } from './strategies/SimulationStrategy.js'
import { AnalysisResultProcessor } from './processors/ResultProcessor.js'
import { AnalysisValidator } from './validators/AnalysisValidator.js'
import { CircuitBreaker } from '../middleware/circuitBreaker.js'

/**
 * 分析配置
 */
const ANALYSIS_CONFIG = {
  maxRetries: 3,
  timeoutMs: 30000,
  enableFallback: true,
  defaultStrategy: 'deepseek',
  fallbackStrategy: 'simulation',
  maxTextLength: 100000, // 100KB
  minTextLength: 100,     // 100字符
  concurrencyLimit: 3,
  cacheEnabled: true,
  cacheTTL: 3600000      // 1小时
}

/**
 * 分析事件类型
 */
export const ANALYSIS_EVENTS = {
  START: 'analysis:start',
  PROGRESS: 'analysis:progress',
  SUCCESS: 'analysis:success',
  ERROR: 'analysis:error',
  FALLBACK: 'analysis:fallback',
  RETRY: 'analysis:retry',
  TIMEOUT: 'analysis:timeout'
}

/**
 * AI分析服务类
 * 统一管理分析流程、策略选择和结果处理
 */
export class AIAnalysisService extends EventEmitter {
  constructor(config = {}) {
    super()
    this.config = { ...ANALYSIS_CONFIG, ...config }
    this.strategies = new Map()
    this.resultProcessor = new AnalysisResultProcessor()
    this.validator = new AnalysisValidator()
    this.circuitBreaker = new CircuitBreaker({
      failureThreshold: 5,
      resetTimeout: 60000,
      monitoringPeriod: 30000
    })
    
    // 当前正在进行的分析任务
    this.activeAnalyses = new Map()
    this.analysisHistory = new Map()
    
    this.initializeStrategies()
    this.setupEventHandlers()
  }

  /**
   * 初始化分析策略
   */
  initializeStrategies() {
    // 注册DeepSeek策略
    this.strategies.set('deepseek', new DeepSeekStrategy({
      timeout: this.config.timeoutMs,
      maxRetries: this.config.maxRetries
    }))

    // 注册模拟策略
    this.strategies.set('simulation', new SimulationStrategy({
      responseTime: 1000, // 1秒模拟响应时间
      realism: 0.85       // 85%真实性
    }))
  }

  /**
   * 设置事件处理器
   */
  setupEventHandlers() {
    if (this.circuitBreaker && typeof this.circuitBreaker.on === 'function') {
      this.circuitBreaker.on('open', () => {
        this.emit(ANALYSIS_EVENTS.FALLBACK, '熔断器开启，启用降级策略')
      })

      this.circuitBreaker.on('halfOpen', () => {
        console.log('熔断器半开状态，尝试恢复主要策略')
      })

      this.circuitBreaker.on('close', () => {
        console.log('熔断器关闭，恢复正常策略')
      })
    } else {
      console.warn('⚠️ 熔断器没有事件处理功能，使用简化版本')
    }
  }

  /**
   * 执行合同分析
   * @param {Object} analysisRequest - 分析请求
   * @returns {Promise<Object>} 分析结果
   */
  async analyzeContract(analysisRequest) {
    const {
      contractId,
      text,
      title = '',
      userId,
      strategy = this.config.defaultStrategy,
      options = {}
    } = analysisRequest

    // 生成分析ID
    const analysisId = this.generateAnalysisId(contractId, userId)
    
    try {
      // 1. 验证请求
      this.validateAnalysisRequest(analysisRequest)
      
      // 2. 检查并发限制
      await this.checkConcurrencyLimit(userId)
      
      // 3. 开始分析
      return await this.executeAnalysis({
        analysisId,
        contractId,
        text,
        title,
        userId,
        strategy,
        options
      })
      
    } catch (error) {
      this.emit(ANALYSIS_EVENTS.ERROR, {
        analysisId,
        error: error.message,
        contractId
      })
      throw error
    }
  }

  /**
   * 执行分析流程
   */
  async executeAnalysis(analysisContext) {
    const { analysisId, text, strategy, options } = analysisContext
    
    // 记录开始分析
    this.activeAnalyses.set(analysisId, {
      ...analysisContext,
      startTime: Date.now(),
      status: 'processing'
    })
    
    this.emit(ANALYSIS_EVENTS.START, {
      analysisId,
      contractId: analysisContext.contractId,
      strategy,
      textLength: text.length
    })

    try {
      // 选择分析策略
      const selectedStrategy = await this.selectStrategy(strategy, text)
      
      // 执行分析
      const result = await this.executeWithStrategy(
        selectedStrategy,
        analysisContext
      )
      
      // 处理分析结果
      const processedResult = await this.resultProcessor.process(result, {
        ...analysisContext,
        strategy: selectedStrategy.name,
        processingTime: Date.now() - this.activeAnalyses.get(analysisId).startTime
      })

      // 验证结果
      this.validator.validateAnalysisResult(processedResult)

      // 更新分析状态
      this.updateAnalysisStatus(analysisId, 'completed', processedResult)
      
      this.emit(ANALYSIS_EVENTS.SUCCESS, {
        analysisId,
        result: processedResult,
        strategy: selectedStrategy.name,
        processingTime: Date.now() - this.activeAnalyses.get(analysisId).startTime
      })

      return processedResult

    } catch (error) {
      this.updateAnalysisStatus(analysisId, 'failed', { error: error.message })
      throw error
    } finally {
      this.activeAnalyses.delete(analysisId)
    }
  }

  /**
   * 选择分析策略
   */
  async selectStrategy(preferredStrategy, text) {
    // 检查熔断器状态
    if (this.circuitBreaker.isOpen()) {
      const fallbackStrategy = this.strategies.get(this.config.fallbackStrategy)
      this.emit(ANALYSIS_EVENTS.FALLBACK, `使用降级策略: ${this.config.fallbackStrategy}`)
      return fallbackStrategy
    }

    // 检查策略可用性
    const strategy = this.strategies.get(preferredStrategy)
    
    if (!strategy) {
      throw new Error(`不支持的分析策略: ${preferredStrategy}`)
    }

    if (!await strategy.isAvailable()) {
      if (!this.config.enableFallback) {
        throw new Error(`策略 ${preferredStrategy} 不可用且未启用降级`)
      }
      
      const fallbackStrategy = this.strategies.get(this.config.fallbackStrategy)
      this.emit(ANALYSIS_EVENTS.FALLBACK, `主要策略不可用，使用降级策略`)
      return fallbackStrategy
    }

    return strategy
  }

  /**
   * 使用指定策略执行分析
   */
  async executeWithStrategy(strategy, analysisContext) {
    const { text, title, options } = analysisContext
    
    // 通过熔断器执行
    return await this.circuitBreaker.execute(async () => {
      return await strategy.analyze({
        text: this.preprocessText(text),
        title,
        options,
        context: {
          timestamp: new Date().toISOString(),
          analysisId: analysisContext.analysisId,
          contractId: analysisContext.contractId
        }
      })
    })
  }

  /**
   * 文本预处理
   */
  preprocessText(text) {
    if (!text) return ''
    
    // 移除多余空白字符
    let processed = text.replace(/\s+/g, ' ').trim()
    
    // 如果文本过长，截断处理
    if (processed.length > this.config.maxTextLength) {
      processed = processed.substring(0, this.config.maxTextLength) + '...'
      console.warn(`文本过长已截断，原长度: ${text.length}, 截断后: ${processed.length}`)
    }
    
    return processed
  }

  /**
   * 验证分析请求
   */
  validateAnalysisRequest(request) {
    const { text, contractId, userId } = request
    
    if (!contractId) {
      throw new Error('合同ID不能为空')
    }
    
    if (!userId) {
      throw new Error('用户ID不能为空')
    }
    
    if (!text || typeof text !== 'string') {
      throw new Error('分析文本不能为空')
    }
    
    if (text.length < this.config.minTextLength) {
      throw new Error(`文本长度不能少于${this.config.minTextLength}字符`)
    }
    
    if (text.length > this.config.maxTextLength * 2) {
      throw new Error(`文本长度不能超过${this.config.maxTextLength * 2}字符`)
    }
  }

  /**
   * 检查并发限制
   */
  async checkConcurrencyLimit(userId) {
    const userAnalyses = Array.from(this.activeAnalyses.values())
      .filter(analysis => analysis.userId === userId)
    
    if (userAnalyses.length >= this.config.concurrencyLimit) {
      throw new Error(`同时分析数量超过限制(${this.config.concurrencyLimit})`)
    }
  }

  /**
   * 更新分析状态
   */
  updateAnalysisStatus(analysisId, status, data = {}) {
    const analysis = this.activeAnalyses.get(analysisId)
    if (analysis) {
      analysis.status = status
      analysis.data = { ...analysis.data, ...data }
      analysis.updatedAt = Date.now()
    }
    
    // 保存到历史记录
    this.analysisHistory.set(analysisId, {
      ...analysis,
      status,
      completedAt: Date.now()
    })
  }

  /**
   * 生成分析ID
   */
  generateAnalysisId(contractId, userId) {
    return `${contractId}_${userId}_${Date.now()}`
  }

  /**
   * 获取分析状态
   */
  getAnalysisStatus(analysisId) {
    return this.activeAnalyses.get(analysisId) || 
           this.analysisHistory.get(analysisId) || 
           null
  }

  /**
   * 获取活跃分析统计
   */
  getActiveAnalysisStats() {
    const analyses = Array.from(this.activeAnalyses.values())
    
    return {
      total: analyses.length,
      byStatus: this.groupBy(analyses, 'status'),
      byStrategy: this.groupBy(analyses, 'strategy'),
      byUser: this.groupBy(analyses, 'userId')
    }
  }

  /**
   * 获取系统健康状态
   */
  getHealthStatus() {
    return {
      circuitBreaker: this.circuitBreaker.getState(),
      activeAnalyses: this.activeAnalyses.size,
      availableStrategies: Array.from(this.strategies.entries())
        .filter(([_, strategy]) => strategy.isAvailable())
        .map(([name, _]) => name),
      config: {
        concurrencyLimit: this.config.concurrencyLimit,
        timeoutMs: this.config.timeoutMs,
        enableFallback: this.config.enableFallback
      }
    }
  }

  /**
   * 取消分析
   */
  cancelAnalysis(analysisId) {
    const analysis = this.activeAnalyses.get(analysisId)
    if (analysis) {
      this.updateAnalysisStatus(analysisId, 'cancelled')
      this.activeAnalyses.delete(analysisId)
      this.emit(ANALYSIS_EVENTS.ERROR, {
        analysisId,
        error: 'Analysis cancelled',
        cancelled: true
      })
      return true
    }
    return false
  }

  /**
   * 清理历史记录
   */
  cleanupHistory(olderThanMs = 24 * 60 * 60 * 1000) { // 默认24小时
    const cutoff = Date.now() - olderThanMs
    
    for (const [analysisId, analysis] of this.analysisHistory) {
      if (analysis.completedAt && analysis.completedAt < cutoff) {
        this.analysisHistory.delete(analysisId)
      }
    }
  }

  /**
   * 工具方法：分组
   */
  groupBy(items, key) {
    return items.reduce((groups, item) => {
      const value = item[key]
      groups[value] = (groups[value] || 0) + 1
      return groups
    }, {})
  }

  /**
   * 优雅关闭
   */
  async shutdown() {
    console.log('正在关闭AI分析服务...')
    
    // 取消所有活跃分析
    for (const analysisId of this.activeAnalyses.keys()) {
      this.cancelAnalysis(analysisId)
    }
    
    // 关闭熔断器
    this.circuitBreaker.destroy()
    
    console.log('AI分析服务已关闭')
  }
}

// 创建全局实例
export const aiAnalysisService = new AIAnalysisService()

// 优雅关闭处理
process.on('SIGTERM', () => aiAnalysisService.shutdown())
process.on('SIGINT', () => aiAnalysisService.shutdown())