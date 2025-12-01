/**
 * 分析策略抽象基类
 * 定义所有分析策略必须实现的接口
 */

/**
 * 分析策略基类
 */
export class AnalysisStrategy {
  constructor(config = {}) {
    this.config = config
    this.name = this.constructor.name.toLowerCase().replace('strategy', '')
  }

  /**
   * 执行分析
   * @param {Object} params - 分析参数
   * @param {string} params.text - 待分析文本
   * @param {string} params.title - 合同标题
   * @param {Object} params.options - 选项
   * @param {Object} params.context - 上下文信息
   * @returns {Promise<Object>} 分析结果
   */
  async analyze(params) {
    throw new Error('analyze方法必须被子类实现')
  }

  /**
   * 检查策略是否可用
   * @returns {Promise<boolean>}
   */
  async isAvailable() {
    return true
  }

  /**
   * 获取策略信息
   * @returns {Object} 策略元信息
   */
  getInfo() {
    return {
      name: this.name,
      description: this.getDescription(),
      version: this.getVersion(),
      capabilities: this.getCapabilities(),
      config: this.config
    }
  }

  /**
   * 获取策略描述
   * @returns {string}
   */
  getDescription() {
    return `${this.name} 分析策略`
  }

  /**
   * 获取策略版本
   * @returns {string}
   */
  getVersion() {
    return '1.0.0'
  }

  /**
   * 获取策略能力
   * @returns {Array<string>}
   */
  getCapabilities() {
    return ['key_terms', 'risk_analysis', 'date_extraction']
  }

  /**
   * 验证分析结果
   * @param {Object} result - 分析结果
   * @returns {boolean}
   */
  validateResult(result) {
    if (!result || typeof result !== 'object') {
      return false
    }

    // 检查必需字段
    const requiredFields = ['success', 'data']
    return requiredFields.every(field => result.hasOwnProperty(field))
  }

  /**
   * 格式化错误信息
   * @param {Error} error - 错误对象
   * @returns {Object} 格式化的错误
   */
  formatError(error) {
    return {
      success: false,
      error: {
        message: error.message,
        code: error.code || 'STRATEGY_ERROR',
        strategy: this.name,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * 记录分析日志
   * @param {string} level - 日志级别
   * @param {string} message - 消息
   * @param {Object} data - 附加数据
   */
  log(level, message, data = {}) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      strategy: this.name,
      level,
      message,
      ...data
    }
    
    console[level](`[${this.name.toUpperCase()}] ${message}`, logEntry)
  }
}

/**
 * 分析结果标准格式
 */
export const ANALYSIS_RESULT_TEMPLATE = {
  success: true,
  data: {
    key_terms: [],
    risk_points: [],
    key_dates: [],
    summary: {},
    metadata: {}
  },
  metadata: {
    strategy: '',
    version: '1.0.0',
    confidence: 0.8,
    processing_time: 0,
    timestamp: new Date().toISOString()
  }
}