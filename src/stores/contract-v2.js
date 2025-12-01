/**
 * 合同管理 Store v2.0
 * 支持新的AI分析功能
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ElMessage, ElNotification } from 'element-plus'
import { contractApiV2 } from '@/api/contract-v2'

export const useContractStoreV2 = defineStore('contractV2', () => {
  // 状态
  const contracts = ref([])
  const currentContract = ref(null)
  const currentAnalysis = ref(null)
  const analysisStatus = ref('pending')
  const loading = ref(false)
  const analyzing = ref(false)
  const analysisProgress = ref(0)
  const analysisMessage = ref('')
  
  // 统计数据
  const stats = ref({
    total: 0,
    byStatus: {},
    byMethod: {},
    avgConfidence: 0
  })
  
  // 系统状态
  const systemStatus = ref({
    available: true,
    models: [],
    activeAnalyses: 0,
    circuitBreaker: 'closed'
  })

  // 计算属性
  const hasActiveAnalysis = computed(() => 
    analyzing.value || ['processing', 'pending'].includes(analysisStatus.value)
  )

  const analysisComplete = computed(() => 
    analysisStatus.value === 'completed' && currentAnalysis.value
  )

  const riskSummary = computed(() => {
    if (!currentAnalysis.value?.risk_points) return null
    
    const risks = currentAnalysis.value.risk_points
    return {
      total: risks.length,
      high: risks.filter(r => r.level === 'high').length,
      medium: risks.filter(r => r.level === 'medium').length,
      low: risks.filter(r => r.level === 'low').length,
      urgentRisks: risks.filter(r => 
        r.level === 'high' && r.confidence > 0.8
      ).length
    }
  })

  const keyTermsSummary = computed(() => {
    if (!currentAnalysis.value?.key_terms) return null
    
    const terms = currentAnalysis.value.key_terms
    return {
      total: terms.length,
      highConfidence: terms.filter(t => t.confidence > 0.8).length,
      categories: [...new Set(terms.map(t => t.category))].filter(Boolean)
    }
  })

  const datesSummary = computed(() => {
    if (!currentAnalysis.value?.key_dates) return null
    
    const dates = currentAnalysis.value.key_dates
    const now = new Date()
    
    return {
      total: dates.length,
      upcoming: dates.filter(d => {
        const date = new Date(d.date_value)
        return date > now && date <= new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
      }).length,
      overdue: dates.filter(d => new Date(d.date_value) < now).length,
      highImportance: dates.filter(d => d.importance === 'high').length
    }
  })

  // === 合同管理操作 ===

  /**
   * 获取合同列表
   */
  const getContracts = async (params = {}) => {
    try {
      loading.value = true
      const response = await contractApiV2.getContracts(params)
      
      if (response.success) {
        contracts.value = response.data
      }
      
      return response
    } catch (error) {
      ElMessage.error(`获取合同列表失败: ${error.message}`)
      throw error
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取单个合同
   */
  const getContract = async (id) => {
    try {
      loading.value = true
      const response = await contractApiV2.getContract(id)
      
      if (response.success) {
        currentContract.value = response.data
      }
      
      return response
    } catch (error) {
      ElMessage.error(`获取合同失败: ${error.message}`)
      throw error
    } finally {
      loading.value = false
    }
  }

  /**
   * 上传合同
   */
  const uploadContract = async (file) => {
    try {
      loading.value = true
      
      const response = await contractApiV2.uploadContract(file)
      
      if (response.success) {
        ElMessage.success('合同上传成功')
        await getContracts() // 刷新列表
      }
      
      return response
    } catch (error) {
      ElMessage.error(`合同上传失败: ${error.message}`)
      throw error
    } finally {
      loading.value = false
    }
  }

  /**
   * 更新合同
   */
  const updateContract = async (id, data) => {
    try {
      const response = await contractApiV2.updateContract(id, data)
      
      if (response.success) {
        ElMessage.success('合同更新成功')
        
        // 更新当前合同
        if (currentContract.value?.id === id) {
          currentContract.value = { ...currentContract.value, ...data }
        }
        
        // 更新列表中的合同
        const index = contracts.value.findIndex(c => c.id === id)
        if (index !== -1) {
          contracts.value[index] = { ...contracts.value[index], ...data }
        }
      }
      
      return response
    } catch (error) {
      ElMessage.error(`合同更新失败: ${error.message}`)
      throw error
    }
  }

  /**
   * 删除合同
   */
  const deleteContract = async (id) => {
    try {
      const response = await contractApiV2.deleteContract(id)
      
      if (response.success) {
        ElMessage.success('合同删除成功')
        
        // 从列表中移除
        const index = contracts.value.findIndex(c => c.id === id)
        if (index !== -1) {
          contracts.value.splice(index, 1)
        }
        
        // 如果删除的是当前合同，清空当前合同
        if (currentContract.value?.id === id) {
          currentContract.value = null
          currentAnalysis.value = null
        }
      }
      
      return response
    } catch (error) {
      ElMessage.error(`合同删除失败: ${error.message}`)
      throw error
    }
  }

  /**
   * 下载合同
   */
  const downloadContract = async (id) => {
    try {
      const contract = contracts.value.find(c => c.id === id) || currentContract.value
      const filename = contract?.file_name || 'contract.pdf'
      
      await contractApiV2.downloadContract(id).then(blob => {
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = filename
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
      })
      
    } catch (error) {
      ElMessage.error(`下载失败: ${error.message}`)
      throw error
    }
  }

  // === 分析功能操作 ===

  /**
   * 获取合同分析结果
   */
  const getContractAnalysis = async (id) => {
    try {
      loading.value = true
      const response = await contractApiV2.getContractAnalysis(id)
      
      if (response.success) {
        currentAnalysis.value = response.data
        analysisStatus.value = response.data.status || 'pending'
      }
      
      return response
    } catch (error) {
      ElMessage.error(`获取分析结果失败: ${error.message}`)
      throw error
    } finally {
      loading.value = false
    }
  }

  /**
   * 分析合同
   */
  const analyzeContract = async (id, options = {}) => {
    try {
      analyzing.value = true
      analysisStatus.value = 'processing'
      analysisProgress.value = 0
      analysisMessage.value = '开始分析...'
      
      const response = await contractApiV2.analyzeContract(id, options)
      
      if (response.success) {
        ElNotification({
          title: '分析已启动',
          message: `正在使用 ${options.strategy || 'deepseek'} 策略分析合同`,
          type: 'info',
          duration: 3000
        })
        
        // 开始轮询状态
        if (options.polling !== false) {
          await pollAnalysisStatus(id)
        }
      }
      
      return response
    } catch (error) {
      analysisStatus.value = 'failed'
      analysisMessage.value = error.message
      ElMessage.error(`分析启动失败: ${error.message}`)
      throw error
    } finally {
      analyzing.value = false
    }
  }

  /**
   * 重新分析合同
   */
  const reanalyzeContract = async (id) => {
    try {
      analyzing.value = true
      const response = await contractApiV2.reanalyzeContract(id)
      
      if (response.success) {
        ElMessage.success('重新分析已启动')
        await pollAnalysisStatus(id)
      }
      
      return response
    } catch (error) {
      ElMessage.error(`重新分析失败: ${error.message}`)
      throw error
    } finally {
      analyzing.value = false
    }
  }

  /**
   * 取消分析
   */
  const cancelAnalysis = async (id) => {
    try {
      const response = await contractApiV2.cancelAnalysis(id)
      
      if (response.success) {
        analyzing.value = false
        analysisStatus.value = 'cancelled'
        analysisMessage.value = '分析已取消'
        ElMessage.success('分析已取消')
      }
      
      return response
    } catch (error) {
      ElMessage.error(`取消分析失败: ${error.message}`)
      throw error
    }
  }

  /**
   * 获取分析状态
   */
  const getAnalysisStatus = async (id) => {
    try {
      const response = await contractApiV2.getAnalysisStatus(id)
      
      if (response.success) {
        const { database, memory } = response.data
        
        // 更新状态
        analysisStatus.value = database.status
        analysisMessage.value = database.error_message || ''
        
        // 计算进度
        if (memory) {
          analysisProgress.value = Math.min(95, Math.round((memory.processingTime / 30000) * 100))
        }
        
        return response.data
      }
    } catch (error) {
      console.error('获取分析状态失败:', error)
    }
  }

  /**
   * 轮询分析状态
   */
  const pollAnalysisStatus = async (id) => {
    try {
      await contractApiV2.pollAnalysisStatus(id, (statusData) => {
        if (statusData.error) {
          analysisStatus.value = 'failed'
          analysisMessage.value = statusData.error
          return
        }
        
        const { database, memory } = statusData
        
        // 更新状态
        analysisStatus.value = database.status
        analysisMessage.value = database.error_message || ''
        
        // 计算进度
        if (memory) {
          const progress = Math.min(95, Math.round((memory.processingTime / 30000) * 100))
          analysisProgress.value = progress
          
          // 更新进度消息
          if (progress < 20) analysisMessage.value = '解析合同文本...'
          else if (progress < 40) analysisMessage.value = '识别关键条款...'
          else if (progress < 60) analysisMessage.value = '分析风险点...'
          else if (progress < 80) analysisMessage.value = '提取关键日期...'
          else if (progress < 95) analysisMessage.value = '生成分析报告...'
          else analysisMessage.value = '即将完成...'
        }
        
        // 分析完成或失败时，获取最终结果
        if (['completed', 'failed', 'cancelled'].includes(database.status)) {
          analyzing.value = false
          analysisProgress.value = database.status === 'completed' ? 100 : 0
          
          if (database.status === 'completed') {
            ElNotification({
              title: '分析完成',
              message: '合同分析已完成，请查看分析结果',
              type: 'success',
              duration: 5000
            })
            // 获取分析结果
            await getContractAnalysis(id)
          } else if (database.status === 'failed') {
            ElNotification({
              title: '分析失败',
              message: database.error_message || '分析过程中出现错误',
              type: 'error',
              duration: 5000
            })
          }
        }
      })
    } catch (error) {
      analyzing.value = false
      analysisStatus.value = 'failed'
      analysisMessage.value = error.message
      console.error('轮询分析状态失败:', error)
    }
  }

  // === 统计和管理操作 ===

  /**
   * 获取分析统计
   */
  const getAnalysisStats = async (params = {}) => {
    try {
      const response = await contractApiV2.getAnalysisStats(params)
      
      if (response.success) {
        stats.value = response.data
      }
      
      return response
    } catch (error) {
      console.error('获取统计失败:', error)
      throw error
    }
  }

  /**
   * 获取AI模型信息
   */
  const getAIModels = async () => {
    try {
      const response = await contractApiV2.getAIModels()
      
      if (response.success) {
        systemStatus.value = {
          available: response.data.available,
          models: response.data.strategies,
          activeAnalyses: response.data.activeAnalyses,
          circuitBreaker: response.data.circuitBreaker.state
        }
      }
      
      return response
    } catch (error) {
      console.error('获取模型信息失败:', error)
      throw error
    }
  }

  /**
   * 健康检查
   */
  const healthCheck = async () => {
    try {
      const response = await contractApiV2.healthCheck()
      return response
    } catch (error) {
      console.error('健康检查失败:', error)
      throw error
    }
  }

  /**
   * 重置熔断器
   */
  const resetCircuitBreaker = async () => {
    try {
      const response = await contractApiV2.resetCircuitBreaker()
      
      if (response.success) {
        ElMessage.success('熔断器重置成功')
        await getAIModels() // 刷新系统状态
      }
      
      return response
    } catch (error) {
      ElMessage.error(`重置失败: ${error.message}`)
      throw error
    }
  }

  // === 批量操作 ===

  /**
   * 批量分析
   */
  const batchAnalyze = async (contractIds, options = {}) => {
    try {
      loading.value = true
      const results = await contractApiV2.batchAnalyze(contractIds, options)
      
      const successful = results.filter(r => r.status === 'fulfilled').length
      const failed = results.filter(r => r.status === 'rejected').length
      
      ElNotification({
        title: '批量分析完成',
        message: `成功: ${successful}, 失败: ${failed}`,
        type: failed > 0 ? 'warning' : 'success',
        duration: 5000
      })
      
      return results
    } catch (error) {
      ElMessage.error(`批量分析失败: ${error.message}`)
      throw error
    } finally {
      loading.value = false
    }
  }

  // === 工具方法 ===

  /**
   * 清空当前状态
   */
  const clearCurrent = () => {
    currentContract.value = null
    currentAnalysis.value = null
    analysisStatus.value = 'pending'
    analysisProgress.value = 0
    analysisMessage.value = ''
  }

  /**
   * 重置分析状态
   */
  const resetAnalysisState = () => {
    analyzing.value = false
    analysisStatus.value = 'pending'
    analysisProgress.value = 0
    analysisMessage.value = ''
  }

  return {
    // 状态
    contracts,
    currentContract,
    currentAnalysis,
    analysisStatus,
    loading,
    analyzing,
    analysisProgress,
    analysisMessage,
    stats,
    systemStatus,
    
    // 计算属性
    hasActiveAnalysis,
    analysisComplete,
    riskSummary,
    keyTermsSummary,
    datesSummary,
    
    // 合同管理
    getContracts,
    getContract,
    uploadContract,
    updateContract,
    deleteContract,
    downloadContract,
    
    // 分析功能
    getContractAnalysis,
    analyzeContract,
    reanalyzeContract,
    cancelAnalysis,
    getAnalysisStatus,
    pollAnalysisStatus,
    
    // 统计管理
    getAnalysisStats,
    getAIModels,
    healthCheck,
    resetCircuitBreaker,
    
    // 批量操作
    batchAnalyze,
    
    // 工具方法
    clearCurrent,
    resetAnalysisState
  }
})