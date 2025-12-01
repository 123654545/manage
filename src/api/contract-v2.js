/**
 * 合同API v2.0
 * 支持新的AI分析功能
 */

import request from './request'

export const contractApiV2 = {
  // === 基础合同操作 ===
  
  // 获取合同列表
  getContracts: async (params = {}) => {
    return request.get('/contracts', { params })
  },

  // 获取单个合同
  getContract: async (id) => {
    return request.get(`/contracts/${id}`)
  },

  // 上传合同
  uploadContract: async (file) => {
    const formData = new FormData()
    formData.append('file', file)
    
    return request.post('/contracts/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  // 更新合同
  updateContract: async (id, data) => {
    return request.put(`/contracts/${id}`, data)
  },

  // 删除合同
  deleteContract: async (id) => {
    return request.delete(`/contracts/${id}`)
  },

  // 下载合同文件
  downloadContract: async (id) => {
    return request.get(`/contracts/${id}/download`, {
      responseType: 'blob'
    })
  },

  // === 分析功能 v2 ===

  // 获取合同分析结果
  getContractAnalysis: async (id) => {
    return request.get(`/analysis-v2/contract/${id}`)
  },

  // 分析合同（使用新接口）
  analyzeContract: async (id, options = {}) => {
    return request.post(`/analysis-v2/contract/${id}/analyze`, {
      strategy: options.strategy || 'deepseek',
      options: options.options || {}
    })
  },

  // 重新分析合同
  reanalyzeContract: async (id) => {
    return request.post(`/analysis-v2/contract/${id}/retry`)
  },

  // 取消分析
  cancelAnalysis: async (id) => {
    return request.post(`/analysis-v2/contract/${id}/cancel`)
  },

  // 获取分析状态
  getAnalysisStatus: async (id) => {
    return request.get(`/analysis-v2/contract/${id}/status`)
  },

  // 实时分析状态（WebSocket或轮询）
  pollAnalysisStatus: async (id, callback) => {
    let attempts = 0
    const maxAttempts = 60 // 最多轮询60次（约5分钟）

    const poll = async () => {
      try {
        const response = await request.get(`/analysis-v2/contract/${id}/status`)
        
        // 调用回调
        if (callback) {
          callback(response.data)
        }

        // 如果分析完成或失败，停止轮询
        if (['completed', 'failed', 'cancelled'].includes(response.data.database.status)) {
          return response.data
        }

        attempts++
        if (attempts < maxAttempts) {
          setTimeout(poll, 5000) // 5秒后再次轮询
        } else {
          throw new Error('分析超时')
        }

      } catch (error) {
        if (callback) {
          callback({ error: error.message })
        }
        throw error
      }
    }

    return poll()
  },

  // === 统计和管理功能 ===

  // 获取分析统计
  getAnalysisStats: async (params = {}) => {
    return request.get('/analysis-v2/stats', { params })
  },

  // 获取AI模型信息
  getAIModels: async () => {
    return request.get('/analysis-v2/models')
  },

  // 健康检查
  healthCheck: async () => {
    return request.get('/analysis-v2/health')
  },

  // 重置熔断器
  resetCircuitBreaker: async () => {
    return request.post('/analysis-v2/circuit-breaker/reset')
  },

  // === 批量操作 ===

  // 批量分析合同
  batchAnalyze: async (contractIds, options = {}) => {
    const promises = contractIds.map(id => 
      this.analyzeContract(id, options)
    )
    return Promise.allSettled(promises)
  },

  // 批量获取分析状态
  batchGetStatus: async (contractIds) => {
    const promises = contractIds.map(id => 
      this.getAnalysisStatus(id)
    )
    return Promise.allSettled(promises)
  },

  // === 高级功能 ===

  // 获取分析进度详情
  getAnalysisProgress: async (id) => {
    const status = await this.getAnalysisStatus(id)
    
    if (!status.data.memory) {
      return {
        status: status.data.database.status,
        progress: status.data.database.status === 'processing' ? 0 : 100,
        message: status.data.database.status === 'processing' ? '准备开始分析...' : '分析已完成'
      }
    }

    const processingTime = status.data.memory.processingTime
    const estimatedTime = 30000 // 估计30秒完成
    
    const progress = Math.min(95, Math.round((processingTime / estimatedTime) * 100))
    
    return {
      status: status.data.database.status,
      progress,
      processingTime,
      message: getProgressMessage(progress, status.data.database.status)
    }
  },

  // 导出分析结果
  exportAnalysisResult: async (id, format = 'json') => {
    const analysis = await this.getContractAnalysis(id)
    const contract = await this.getContract(id)
    
    if (format === 'json') {
      return {
        contract: contract.data,
        analysis: analysis.data,
        exported_at: new Date().toISOString()
      }
    } else if (format === 'pdf') {
      // 这里可以实现PDF导出
      throw new Error('PDF导出功能待实现')
    }
  },

  // 分析结果对比
  compareAnalysis: async (id1, id2) => {
    const [analysis1, analysis2] = await Promise.all([
      this.getContractAnalysis(id1),
      this.getContractAnalysis(id2)
    ])

    return {
      contract1: { id: id1, ...analysis1.data },
      contract2: { id: id2, ...analysis2.data },
      comparison: compareAnalysisData(analysis1.data, analysis2.data),
      compared_at: new Date().toISOString()
    }
  }
}

// === 辅助函数 ===

/**
 * 获取进度消息
 */
function getProgressMessage(progress, status) {
  const messages = {
    0: '开始分析...',
    10: '解析合同文本...',
    25: '识别关键条款...',
    40: '分析风险点...',
    60: '提取关键日期...',
    80: '生成分析报告...',
    95: '保存分析结果...'
  }

  if (status === 'failed') {
    return '分析失败'
  } else if (status === 'cancelled') {
    return '分析已取消'
  } else if (status === 'completed') {
    return '分析完成'
  }

  // 根据进度返回相应消息
  const progressKey = Object.keys(messages)
    .sort((a, b) => b - a)
    .find(key => progress >= parseInt(key))

  return messages[progressKey] || '正在分析...'
}

/**
 * 对比分析数据
 */
function compareAnalysisData(data1, data2) {
  const comparison = {
    keyTerms: {
      count1: data1.key_terms?.length || 0,
      count2: data2.key_terms?.length || 0,
      common: findCommonItems(data1.key_terms, data2.key_terms, 'term'),
      unique1: findUniqueItems(data1.key_terms, data2.key_terms, 'term'),
      unique2: findUniqueItems(data2.key_terms, data1.key_terms, 'term')
    },
    riskPoints: {
      count1: data1.risk_points?.length || 0,
      count2: data2.risk_points?.length || 0,
      common: findCommonItems(data1.risk_points, data2.risk_points, 'risk'),
      unique1: findUniqueItems(data1.risk_points, data2.risk_points, 'risk'),
      unique2: findUniqueItems(data2.risk_points, data1.risk_points, 'risk'),
      levelDistribution: compareRiskLevels(data1.risk_points, data2.risk_points)
    },
    confidence: {
      score1: data1.metadata?.confidence || 0,
      score2: data2.metadata?.confidence || 0,
      difference: Math.abs((data1.metadata?.confidence || 0) - (data2.metadata?.confidence || 0))
    }
  }

  return comparison
}

/**
 * 查找共同项
 */
function findCommonItems(array1, array2, key) {
  if (!array1 || !array2) return []
  
  return array1.filter(item1 => 
    array2.some(item2 => item1[key] === item2[key])
  )
}

/**
 * 查找唯一项
 */
function findUniqueItems(array1, array2, key) {
  if (!array1 || !array2) return array1 || []
  
  return array1.filter(item1 => 
    !array2.some(item2 => item1[key] === item2[key])
  )
}

/**
 * 对比风险级别分布
 */
function compareRiskLevels(risks1, risks2) {
  const getDistribution = (risks) => {
    if (!risks) return { high: 0, medium: 0, low: 0 }
    
    return risks.reduce((dist, risk) => {
      const level = risk.level || 'medium'
      dist[level] = (dist[level] || 0) + 1
      return dist
    }, { high: 0, medium: 0, low: 0 })
  }

  return {
    contract1: getDistribution(risks1),
    contract2: getDistribution(risks2)
  }
}