/**
 * 分析结果验证器
 * 验证分析结果的完整性和准确性
 */

/**
 * 验证规则配置
 */
const VALIDATION_RULES = {
  keyTerms: {
    requiredFields: ['term', 'value', 'confidence'],
    confidenceRange: [0, 1],
    maxTerms: 20,
    minConfidence: 0.3
  },
  riskPoints: {
    requiredFields: ['risk', 'description', 'level', 'suggestion'],
    validLevels: ['high', 'medium', 'low'],
    validImpactLevels: ['非常严重', '严重', '一般', '轻微'],
    confidenceRange: [0, 1],
    maxRisks: 30,
    minConfidence: 0.3
  },
  keyDates: {
    requiredFields: ['date_type', 'date_value'],
    validImportance: ['high', 'medium', 'low'],
    maxDates: 20,
    dateFormat: /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4})$/
  }
}

/**
 * 分析结果验证器
 */
export class AnalysisValidator {
  constructor(config = {}) {
    this.rules = { ...VALIDATION_RULES, ...config }
    this.errors = []
    this.warnings = []
  }

  /**
   * 验证分析结果
   * @param {Object} result - 分析结果
   * @returns {Object} 验证结果
   */
  validateAnalysisResult(result) {
    this.errors = []
    this.warnings = []

    try {
      // 1. 验证基本结构
      this.validateBasicStructure(result)

      // 2. 验证数据部分
      if (result.data) {
        this.validateKeyTerms(result.data.key_terms)
        this.validateRiskPoints(result.data.risk_points)
        this.validateKeyDates(result.data.key_dates)
        this.validateSummary(result.data.summary)
      }

      // 3. 验证元数据
      this.validateMetadata(result.metadata)

      // 4. 验证数据一致性
      this.validateDataConsistency(result)

      return {
        valid: this.errors.length === 0,
        errors: this.errors,
        warnings: this.warnings,
        score: this.calculateValidationScore(result)
      }

    } catch (error) {
      this.errors.push({
        type: 'validation_error',
        message: `验证过程出错: ${error.message}`,
        severity: 'high'
      })

      return {
        valid: false,
        errors: this.errors,
        warnings: this.warnings,
        score: 0
      }
    }
  }

  /**
   * 验证基本结构
   */
  validateBasicStructure(result) {
    if (!result || typeof result !== 'object') {
      this.errors.push({
        type: 'structure',
        field: 'root',
        message: '分析结果必须是对象类型',
        severity: 'high'
      })
      return
    }

    if (!result.hasOwnProperty('success')) {
      this.errors.push({
        type: 'structure',
        field: 'success',
        message: '缺少success字段',
        severity: 'high'
      })
    }

    if (!result.data) {
      this.errors.push({
        type: 'structure',
        field: 'data',
        message: '缺少data字段',
        severity: 'high'
      })
    }
  }

  /**
   * 验证关键条款
   */
  validateKeyTerms(keyTerms) {
    if (!Array.isArray(keyTerms)) {
      this.errors.push({
        type: 'data_type',
        field: 'key_terms',
        message: 'key_terms必须是数组类型',
        severity: 'high'
      })
      return
    }

    if (keyTerms.length > this.rules.keyTerms.maxTerms) {
      this.warnings.push({
        type: 'data_size',
        field: 'key_terms',
        message: `关键条款数量过多(${keyTerms.length} > ${this.rules.keyTerms.maxTerms})`,
        severity: 'medium'
      })
    }

    keyTerms.forEach((term, index) => {
      // 检查必需字段
      this.rules.keyTerms.requiredFields.forEach(field => {
        if (!term[field] || term[field] === '') {
          this.errors.push({
            type: 'missing_field',
            field: `key_terms[${index}].${field}`,
            message: `缺少必需字段: ${field}`,
            severity: 'high'
          })
        }
      })

      // 检查置信度范围
      if (term.confidence !== undefined) {
        const [min, max] = this.rules.keyTerms.confidenceRange
        if (term.confidence < min || term.confidence > max) {
          this.errors.push({
            type: 'invalid_value',
            field: `key_terms[${index}].confidence`,
            message: `置信度必须在${min}-${max}之间`,
            severity: 'high'
          })
        }

        if (term.confidence < this.rules.keyTerms.minConfidence) {
          this.warnings.push({
            type: 'low_confidence',
            field: `key_terms[${index}].confidence`,
            message: `置信度过低: ${term.confidence}`,
            severity: 'low'
          })
        }
      }

      // 检查字段长度
      if (term.term && term.term.length > 50) {
        this.warnings.push({
          type: 'field_length',
          field: `key_terms[${index}].term`,
          message: '条款名称过长',
          severity: 'low'
        })
      }

      if (term.value && term.value.length > 200) {
        this.warnings.push({
          type: 'field_length',
          field: `key_terms[${index}].value`,
          message: '条款值过长',
          severity: 'low'
        })
      }
    })
  }

  /**
   * 验证风险点
   */
  validateRiskPoints(riskPoints) {
    if (!Array.isArray(riskPoints)) {
      this.errors.push({
        type: 'data_type',
        field: 'risk_points',
        message: 'risk_points必须是数组类型',
        severity: 'high'
      })
      return
    }

    if (riskPoints.length > this.rules.riskPoints.maxRisks) {
      this.warnings.push({
        type: 'data_size',
        field: 'risk_points',
        message: `风险点数量过多(${riskPoints.length} > ${this.rules.riskPoints.maxRisks})`,
        severity: 'medium'
      })
    }

    riskPoints.forEach((risk, index) => {
      // 检查必需字段
      this.rules.riskPoints.requiredFields.forEach(field => {
        if (!risk[field] || risk[field] === '') {
          this.errors.push({
            type: 'missing_field',
            field: `risk_points[${index}].${field}`,
            message: `缺少必需字段: ${field}`,
            severity: 'high'
          })
        }
      })

      // 检查风险级别
      if (risk.level && !this.rules.riskPoints.validLevels.includes(risk.level)) {
        this.errors.push({
          type: 'invalid_value',
          field: `risk_points[${index}].level`,
          message: `无效的风险级别: ${risk.level}`,
          severity: 'high'
        })
      }

      // 检查影响程度
      if (risk.impact_level && !this.rules.riskPoints.validImpactLevels.includes(risk.impact_level)) {
        this.errors.push({
          type: 'invalid_value',
          field: `risk_points[${index}].impact_level`,
          message: `无效的影响程度: ${risk.impact_level}`,
          severity: 'high'
        })
      }

      // 检查置信度范围
      if (risk.confidence !== undefined) {
        const [min, max] = this.rules.riskPoints.confidenceRange
        if (risk.confidence < min || risk.confidence > max) {
          this.errors.push({
            type: 'invalid_value',
            field: `risk_points[${index}].confidence`,
            message: `置信度必须在${min}-${max}之间`,
            severity: 'high'
          })
        }
      }

      // 检查字段长度
      if (risk.risk && risk.risk.length > 100) {
        this.warnings.push({
          type: 'field_length',
          field: `risk_points[${index}].risk`,
          message: '风险类型名称过长',
          severity: 'low'
        })
      }

      if (risk.description && risk.description.length > 500) {
        this.warnings.push({
          type: 'field_length',
          field: `risk_points[${index}].description`,
          message: '风险描述过长',
          severity: 'medium'
        })
      }

      if (risk.suggestion && risk.suggestion.length > 300) {
        this.warnings.push({
          type: 'field_length',
          field: `risk_points[${index}].suggestion`,
          message: '建议措施过长',
          severity: 'medium'
        })
      }
    })
  }

  /**
   * 验证关键日期
   */
  validateKeyDates(keyDates) {
    if (!Array.isArray(keyDates)) {
      this.errors.push({
        type: 'data_type',
        field: 'key_dates',
        message: 'key_dates必须是数组类型',
        severity: 'high'
      })
      return
    }

    if (keyDates.length > this.rules.keyDates.maxDates) {
      this.warnings.push({
        type: 'data_size',
        field: 'key_dates',
        message: `关键日期数量过多(${keyDates.length} > ${this.rules.keyDates.maxDates})`,
        severity: 'medium'
      })
    }

    keyDates.forEach((date, index) => {
      // 检查必需字段
      this.rules.keyDates.requiredFields.forEach(field => {
        if (!date[field] || date[field] === '') {
          this.errors.push({
            type: 'missing_field',
            field: `key_dates[${index}].${field}`,
            message: `缺少必需字段: ${field}`,
            severity: 'high'
          })
        }
      })

      // 检查重要性级别
      if (date.importance && !this.rules.keyDates.validImportance.includes(date.importance)) {
        this.errors.push({
          type: 'invalid_value',
          field: `key_dates[${index}].importance`,
          message: `无效的重要性级别: ${date.importance}`,
          severity: 'high'
        })
      }

      // 检查日期格式
      if (date.date_value && !this.rules.keyDates.dateFormat.test(date.date_value)) {
        this.errors.push({
          type: 'invalid_format',
          field: `key_dates[${index}].date_value`,
          message: `无效的日期格式: ${date.date_value}`,
          severity: 'high'
        })
      } else if (date.date_value) {
        // 检查日期合理性
        this.validateDateReasonability(date.date_value, index)
      }

      // 检查日期类型重复
      const duplicates = keyDates.filter((d, i) => 
        d.date_type === date.date_type && i !== index
      )
      if (duplicates.length > 0) {
        this.warnings.push({
          type: 'duplicate_value',
          field: `key_dates[${index}].date_type`,
          message: `重复的日期类型: ${date.date_type}`,
          severity: 'medium'
        })
      }
    })
  }

  /**
   * 验证日期合理性
   */
  validateDateReasonability(dateStr, index) {
    try {
      const date = new Date(dateStr)
      const now = new Date()

      // 检查日期范围
      if (date.getFullYear() < 1900 || date.getFullYear() > 2100) {
        this.warnings.push({
          type: 'unreasonable_date',
          field: `key_dates[${index}].date_value`,
          message: `日期超出合理范围: ${dateStr}`,
          severity: 'medium'
        })
      }

      // 检查过于久远的日期
      const tenYearsAgo = new Date(now.getFullYear() - 10, 0, 1)
      if (date < tenYearsAgo) {
        this.warnings.push({
          type: 'old_date',
          field: `key_dates[${index}].date_value`,
          message: `日期过于久远: ${dateStr}`,
          severity: 'low'
        })
      }

    } catch (error) {
      this.errors.push({
        type: 'invalid_date',
        field: `key_dates[${index}].date_value`,
        message: `无法解析日期: ${dateStr}`,
        severity: 'high'
      })
    }
  }

  /**
   * 验证摘要信息
   */
  validateSummary(summary) {
    if (!summary || typeof summary !== 'object') {
      this.warnings.push({
        type: 'missing_data',
        field: 'summary',
        message: '缺少摘要信息',
        severity: 'low'
      })
      return
    }

    const summaryFields = ['contract_type', 'main_obligations', 'special_terms', 'compliance_notes']
    summaryFields.forEach(field => {
      if (summary[field] && typeof summary[field] === 'string' && summary[field].length > 500) {
        this.warnings.push({
          type: 'field_length',
          field: `summary.${field}`,
          message: `摘要字段过长: ${field}`,
          severity: 'medium'
        })
      }
    })
  }

  /**
   * 验证元数据
   */
  validateMetadata(metadata) {
    if (!metadata || typeof metadata !== 'object') {
      this.warnings.push({
        type: 'missing_data',
        field: 'metadata',
        message: '缺少元数据',
        severity: 'low'
      })
      return
    }

    // 检查置信度
    if (metadata.confidence !== undefined) {
      if (metadata.confidence < 0 || metadata.confidence > 1) {
        this.errors.push({
          type: 'invalid_value',
          field: 'metadata.confidence',
          message: '总体置信度必须在0-1之间',
          severity: 'high'
        })
      }
    }

    // 检查处理时间
    if (metadata.processing_time !== undefined) {
      if (typeof metadata.processing_time !== 'number' || metadata.processing_time < 0) {
        this.errors.push({
          type: 'invalid_value',
          field: 'metadata.processing_time',
          message: '处理时间必须是非负数',
          severity: 'high'
        })
      }

      if (metadata.processing_time > 300000) { // 5分钟
        this.warnings.push({
          type: 'performance',
          field: 'metadata.processing_time',
          message: `处理时间过长: ${metadata.processing_time}ms`,
          severity: 'medium'
        })
      }
    }
  }

  /**
   * 验证数据一致性
   */
  validateDataConsistency(result) {
    if (!result.data) return

    // 检查置信度一致性
    const overallConfidence = result.metadata?.confidence
    if (overallConfidence !== undefined && result.data.risk_points?.length > 0) {
      const avgRiskConfidence = result.data.risk_points.reduce((sum, risk) => 
        sum + (risk.confidence || 0.5), 0) / result.data.risk_points.length

      const diff = Math.abs(overallConfidence - avgRiskConfidence)
      if (diff > 0.3) {
        this.warnings.push({
          type: 'consistency',
          field: 'confidence',
          message: `总体置信度与风险点平均置信度差异过大: ${diff.toFixed(2)}`,
          severity: 'medium'
        })
      }
    }

    // 检查数据分布合理性
    const termsCount = result.data.key_terms?.length || 0
    const risksCount = result.data.risk_points?.length || 0
    const datesCount = result.data.key_dates?.length || 0

    if (termsCount === 0 && risksCount === 0 && datesCount === 0) {
      this.errors.push({
        type: 'empty_result',
        field: 'data',
        message: '分析结果为空',
        severity: 'high'
      })
    }

    if (risksCount > 20) {
      this.warnings.push({
        type: 'data_distribution',
        field: 'risk_points',
        message: `风险点数量异常: ${risksCount}`,
        severity: 'high'
      })
    }
  }

  /**
   * 计算验证得分
   */
  calculateValidationScore(result) {
    if (this.errors.length > 0) return 0

    let score = 100

    // 根据警告数量扣分
    const warningPenalties = {
      high: 15,
      medium: 10,
      low: 5
    }

    this.warnings.forEach(warning => {
      score -= warningPenalties[warning.severity] || 5
    })

    return Math.max(0, score)
  }

  /**
   * 获取验证报告
   */
  getValidationReport() {
    return {
      errors: this.errors,
      warnings: this.warnings,
      summary: {
        error_count: this.errors.length,
        warning_count: this.warnings.length,
        high_severity: this.errors.filter(e => e.severity === 'high').length,
        medium_severity: this.warnings.filter(w => w.severity === 'medium').length,
        low_severity: this.warnings.filter(w => w.severity === 'low').length
      }
    }
  }
}