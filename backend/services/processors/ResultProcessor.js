/**
 * 分析结果处理器
 * 负责分析结果的后处理、增强和格式化
 */

import { EventEmitter } from 'events'

/**
 * 处理器配置
 */
const PROCESSOR_CONFIG = {
  enableEnhancement: true,
  enableValidation: true,
  enableScoring: true,
  enableRanking: true,
  riskScoring: {
    highWeight: 3,
    mediumWeight: 2,
    lowWeight: 1,
    confidenceWeight: 0.5
  },
  termScoring: {
    baseScore: 0.7,
    contextBonus: 0.2,
    confidenceBonus: 0.1
  }
}

/**
 * 分析结果处理器
 */
export class AnalysisResultProcessor extends EventEmitter {
  constructor(config = {}) {
    super()
    this.config = { ...PROCESSOR_CONFIG, ...config }
  }

  /**
   * 处理分析结果
   */
  async process(result, context = {}) {
    try {
      this.emit('processor:start', context)
      
      let processed = result

      // 1. 标准化数据格式
      processed = this.normalizeResult(processed)

      // 2. 验证数据完整性
      if (this.config.enableValidation) {
        processed = await this.validateResult(processed)
      }

      // 3. 增强分析结果
      if (this.config.enableEnhancement) {
        processed = await this.enhanceResult(processed, context)
      }

      // 4. 计算评分和排名
      if (this.config.enableScoring) {
        processed = await this.scoreResult(processed)
      }

      // 5. 生成统计信息
      processed = await this.generateStatistics(processed)

      this.emit('processor:complete', {
        ...context,
        result: processed
      })

      return processed

    } catch (error) {
      this.emit('processor:error', {
        ...context,
        error: error.message
      })
      throw new Error(`结果处理失败: ${error.message}`)
    }
  }

  /**
   * 标准化分析结果格式
   */
  normalizeResult(result) {
    // 确保数据完整性
    const cleaned = {
      success: true,
      data: {
        key_terms: result.data?.key_terms || [],
        risk_points: result.data?.risk_points || [],
        key_dates: result.data?.key_dates || [],
        summary: result.data?.summary || {}
      },
      metadata: {
        ...result.metadata,
        processed_at: new Date().toISOString(),
        processor_version: '2.0.0'
      }
    }

    return cleaned
  }

  /**
   * 验证分析结果
   */
  async validateResult(result) {
    if (!result.data) return result

    const validated = { ...result }

    // 标准化关键条款
    if (validated.data.key_terms) {
      validated.data.key_terms = validated.data.key_terms.map(term => ({
        term: String(term.term || '').trim(),
        value: String(term.value || '').trim(),
        confidence: Math.max(0, Math.min(1, Number(term.confidence) || 0.5)),
        context: String(term.context || '').trim(),
        category: this.categorizeTerm(term.term)
      }))
    }

    // 标准化风险点
    if (validated.data.risk_points) {
      validated.data.risk_points = validated.data.risk_points.map(risk => ({
        risk: String(risk.risk || '').trim(),
        description: String(risk.description || '').trim(),
        level: this.normalizeRiskLevel(risk.level),
        suggestion: String(risk.suggestion || '').trim(),
        confidence: Math.max(0, Math.min(1, Number(risk.confidence) || 0.5)),
        related_clause: String(risk.related_clause || '').trim(),
        legal_basis: String(risk.legal_basis || '').trim(),
        impact_level: this.normalizeImpactLevel(risk.impact_level)
      }))
    }

    // 标准化关键日期
    if (validated.data.key_dates) {
      validated.data.key_dates = validated.data.key_dates.map(date => ({
        date_type: String(date.date_type || '').trim(),
        date_value: this.normalizeDate(date.date_value),
        description: String(date.description || '').trim(),
        importance: this.normalizeImportance(date.importance)
      }))
    }

    return validated
  }

  /**
   * 增强分析结果
   */
  async enhanceResult(result, context) {
    if (!result.data) return result

    const enhanced = { ...result }

    // 增强风险点
    enhanced.data.risk_points = enhanced.data.risk_points.map(risk => ({
      ...risk,
      score: this.calculateRiskScore(risk),
      tags: this.generateRiskTags(risk),
      enhanced_suggestion: this.enhanceSuggestion(risk),
      priority: this.calculatePriority(risk)
    }))

    // 增强关键条款
    enhanced.data.key_terms = enhanced.data.key_terms.map(term => ({
      ...term,
      importance_score: this.calculateImportanceScore(term),
      description: this.generateDescription(term),
      verified: term.confidence > 0.8
    }))

    // 增强关键日期
    enhanced.data.key_dates = enhanced.data.key_dates.map(date => ({
      ...date,
      days_remaining: this.calculateDaysRemaining(date.date_value),
      status: this.calculateDateStatus(date.date_value),
      alert_required: this.requiresAlert(date)
    }))

    return enhanced
  }

  /**
   * 计算评分
   */
  async scoreResult(result) {
    if (!result.data) return result

    const scored = { ...result }

    // 计算各部分置信度
    const termsConfidence = this.calculateTermsConfidence(scored.data.key_terms)
    const risksConfidence = this.calculateRisksConfidence(scored.data.risk_points)
    const datesConfidence = this.calculateDatesConfidence(scored.data.key_dates)

    // 更新总体置信度
    scored.metadata.confidence = this.calculateOverallConfidence(
      termsConfidence,
      risksConfidence,
      datesConfidence
    )

    scored.metadata.confidence_breakdown = {
      terms: termsConfidence,
      risks: risksConfidence,
      dates: datesConfidence
    }

    return scored
  }

  /**
   * 生成统计信息
   */
  async generateStatistics(result) {
    if (!result.data) return result

    const stats = {
      contract_analysis: {
        total_risks: result.data.risk_points?.length || 0,
        high_risks: result.data.risk_points?.filter(r => r.level === 'high').length || 0,
        medium_risks: result.data.risk_points?.filter(r => r.level === 'medium').length || 0,
        low_risks: result.data.risk_points?.filter(r => r.level === 'low').length || 0,
        key_terms_count: result.data.key_terms?.length || 0,
        key_dates_count: result.data.key_dates?.length || 0,
        avg_confidence: result.metadata.confidence || 0
      },
      generated_at: new Date().toISOString()
    }

    const withStats = { ...result }
    withStats.statistics = stats

    return withStats
  }

  // === 工具方法 ===

  categorizeTerm(term) {
    const categories = {
      '甲方': 'party',
      '乙方': 'party',
      '合同金额': 'financial',
      '服务期限': 'duration',
      '签订日期': 'date',
      '违约责任': 'legal',
      '保密条款': 'legal',
      '争议解决': 'legal',
      '不可抗力': 'legal',
      '自动续约': 'renewal'
    }
    return categories[term] || 'general'
  }

  normalizeRiskLevel(level) {
    const validLevels = ['high', 'medium', 'low']
    return validLevels.includes(level) ? level : 'medium'
  }

  normalizeImpactLevel(level) {
    const validLevels = ['非常严重', '严重', '一般', '轻微']
    return validLevels.includes(level) ? level : '一般'
  }

  normalizeImportance(importance) {
    const validLevels = ['high', 'medium', 'low']
    return validLevels.includes(importance) ? importance : 'medium'
  }

  normalizeDate(date) {
    if (!date) return ''
    return date.toString().replace(/[年月日]/g, '-').replace(/-+/g, '-').replace(/-$/, '')
  }

  calculateRiskScore(risk) {
    const levelScores = {
      high: 3,
      medium: 2,
      low: 1
    }

    const levelScore = levelScores[risk.level] || 2
    const confidenceBonus = risk.confidence * 0.5

    return Math.round((levelScore + confidenceBonus) * 100) / 100
  }

  generateRiskTags(risk) {
    const tags = []

    if (risk.level === 'high') tags.push('紧急处理')
    if (risk.confidence > 0.8) tags.push('高置信度')
    if (risk.impact_level === '非常严重') tags.push('重大影响')
    if (risk.legal_basis) tags.push('法律依据')
    if (risk.related_clause) tags.push('条款明确')

    return tags
  }

  enhanceSuggestion(risk) {
    const prefixes = {
      high: '建议尽快处理此风险，',
      medium: '建议关注此风险，',
      low: '建议留意此风险，'
    }

    return `${prefixes[risk.level] || '建议，'}${risk.suggestion}`
  }

  calculatePriority(risk) {
    let priority = 2 // 默认中优先级

    if (risk.level === 'high') priority = 1
    if (risk.level === 'low') priority = 3
    if (risk.confidence > 0.9) priority -= 1
    if (risk.impact_level === '非常严重') priority = 1

    return Math.max(1, Math.min(3, priority))
  }

  calculateImportanceScore(term) {
    let score = 0.5

    const categoryScores = {
      financial: 1,
      party: 0.9,
      legal: 0.8,
      duration: 0.8,
      date: 0.7
    }

    score = categoryScores[term.category] || 0.5
    score += term.confidence * 0.3

    return Math.min(1, Math.round(score * 100) / 100)
  }

  generateDescription(term) {
    const descriptions = {
      '甲方': '合同中的甲方身份信息',
      '乙方': '合同中的乙方身份信息',
      '合同金额': '合同约定的交易金额',
      '服务期限': '合同服务的有效期限',
      '签订日期': '合同的签订时间'
    }

    return descriptions[term.term] || `合同中的${term.term}相关信息`
  }

  calculateTermsConfidence(terms) {
    if (!terms?.length) return 0.5
    
    const total = terms.reduce((sum, term) => sum + (term.confidence || 0.5), 0)
    return Math.round((total / terms.length) * 100) / 100
  }

  calculateRisksConfidence(risks) {
    if (!risks?.length) return 0.5
    
    const total = risks.reduce((sum, risk) => sum + (risk.confidence || 0.5), 0)
    return Math.round((total / risks.length) * 100) / 100
  }

  calculateDatesConfidence(dates) {
    if (!dates?.length) return 0.5
    return 0.9 // 日期提取相对准确
  }

  calculateOverallConfidence(termsConf, risksConf, datesConf) {
    const weights = {
      terms: 0.3,
      risks: 0.5,
      dates: 0.2
    }

    const overall = (
      termsConf * weights.terms +
      risksConf * weights.risks +
      datesConf * weights.dates
    )

    return Math.round(overall * 100) / 100
  }

  calculateDaysRemaining(dateValue) {
    if (!dateValue) return null

    try {
      const date = new Date(dateValue)
      const now = new Date()
      const diffTime = date - now
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      return diffDays
    } catch {
      return null
    }
  }

  calculateDateStatus(dateValue) {
    const days = this.calculateDaysRemaining(dateValue)
    
    if (days === null) return 'unknown'
    if (days < 0) return 'expired'
    if (days <= 7) return 'urgent'
    if (days <= 30) return 'upcoming'
    return 'normal'
  }

  requiresAlert(date) {
    const status = this.calculateDateStatus(date.date_value)
    return ['expired', 'urgent'].includes(status)
  }
}