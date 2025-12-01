/**
 * AI分析API路由 v2.0
 * 重写版本，更加模块化和可靠
 */

import express from 'express'
import { authenticateToken } from '../middleware/auth.js'
import { supabase, supabaseAdmin } from '../config/database.js'
import { aiAnalysisService, ANALYSIS_EVENTS } from '../services/AIAnalysisService.js'
import { AnalysisValidator } from '../services/validators/AnalysisValidator.js'
import { AppError, asyncHandler } from '../middleware/errorHandler.js'

const router = express.Router()
const validator = new AnalysisValidator()

// === 中间件 ===

/**
 * 验证分析请求
 */
const validateAnalysisRequest = async (req, res, next) => {
  try {
    const { contractId } = req.params

    if (!contractId) {
      throw new AppError('合同ID不能为空', 400, 'MISSING_CONTRACT_ID')
    }

    // 获取合同信息
    const { data: contract, error: contractError } = await supabase
      .from('contracts')
      .select('*')
      .eq('id', contractId)
      .eq('user_id', req.user.id)
      .single()

    if (contractError || !contract) {
      throw new AppError('合同不存在', 404, 'CONTRACT_NOT_FOUND')
    }

    if (!contract.extracted_text || contract.extracted_text.trim().length === 0) {
      throw new AppError('合同文本为空，无法进行分析', 400, 'EMPTY_CONTRACT_TEXT')
    }

    req.contract = contract
    next()
  } catch (error) {
    next(error)
  }
}

/**
 * 检查分析限制
 */
const checkAnalysisLimits = async (req, res, next) => {
  try {
    const userId = req.user.id
    const contractId = req.contract.id

    // 检查该合同是否有正在进行的分析
    const { data: ongoingAnalysis } = await supabaseAdmin
      .from('contract_analyses')
      .select('id, status')
      .eq('contract_id', contractId)
      .eq('status', 'processing')
      .limit(1)
      .maybeSingle()

    if (ongoingAnalysis) {
      throw new AppError('该合同正在分析中，请等待当前分析完成', 409, 'ANALYSIS_IN_PROGRESS')
    }

    // 检查用户同时分析数量限制
    const { data: userAnalyses } = await supabaseAdmin
      .from('contract_analyses')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'processing')
      .limit(3)

    if (userAnalyses && userAnalyses.length >= 3) {
      throw new AppError('同时分析合同数量过多，请等待部分分析完成', 429, 'TOO_MANY_ANALYSES')
    }

    next()
  } catch (error) {
    next(error)
  }
}

// === 路由定义 ===

/**
 * 获取合同分析结果
 */
router.get('/contract/:contractId', authenticateToken, asyncHandler(async (req, res) => {
  const { contractId } = req.params

  // 验证合同所有权
  const { data: contract, error: contractError } = await supabase
    .from('contracts')
    .select('id, user_id')
    .eq('id', contractId)
    .eq('user_id', req.user.id)
    .single()

  if (contractError || !contract) {
    throw new AppError('合同不存在', 404, 'CONTRACT_NOT_FOUND')
  }

  // 获取最新分析结果
  const { data: analysis, error } = await supabase
    .from('contract_analyses')
    .select('*')
    .eq('contract_id', contractId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error && error.code !== 'PGRST116') {
    console.error('查询分析记录错误:', error)
    throw new AppError('查询分析结果失败', 500, 'QUERY_ERROR')
  }

  // 如果没有分析记录，返回默认结构
  const result = analysis || {
    id: null,
    contract_id: contractId,
    status: 'pending',
    key_terms: [],
    risk_points: [],
    key_dates: [],
    error_message: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }

  res.json({
    success: true,
    data: result
  })
}))

/**
 * 启动合同分析
 */
router.post('/contract/:contractId/analyze', 
  authenticateToken,
  validateAnalysisRequest,
  checkAnalysisLimits,
  asyncHandler(async (req, res) => {
    const { contractId } = req.params
    const { strategy = 'deepseek', options = {} } = req.body

    try {
      // 更新合同状态为处理中
      await supabaseAdmin
        .from('contract_analyses')
        .upsert({
          contract_id: contractId,
          status: 'processing',
          analysis_type: 'contract_analysis',
          content: {},
          key_terms: [],
          risk_points: [],
          key_dates: [],
          error_message: null
        }, { onConflict: 'contract_id' })

      // 异步执行分析
      aiAnalysisService.analyzeContract({
        contractId,
        text: req.contract.extracted_text,
        title: req.contract.title,
        userId: req.user.id,
        strategy,
        options
      }).then(async (result) => {
        await handleAnalysisSuccess(contractId, result)
      }).catch(async (error) => {
        await handleAnalysisFailure(contractId, error)
      })

      // 立即返回响应
      const healthStatus = aiAnalysisService.getHealthStatus()
      
      res.status(202).json({
        success: true,
        message: '分析任务已启动，请稍后查看结果',
        data: {
          contractId,
          strategy,
          estimatedTime: Math.max(5, Math.ceil(req.contract.extracted_text.length / 1000)),
          serviceHealth: {
            available: healthStatus.availableStrategies.length > 0,
            activeAnalyses: healthStatus.activeAnalyses,
            circuitBreaker: healthStatus.circuitBreaker.state
          }
        }
      })

    } catch (error) {
      throw error
    }
  })
)

/**
 * 重新分析合同
 */
router.post('/contract/:contractId/retry', 
  authenticateToken,
  validateAnalysisRequest,
  asyncHandler(async (req, res) => {
    const { contractId } = req.params

    try {
      // 重置分析状态
      const { error: resetError } = await supabaseAdmin
        .from('contract_analyses')
        .update({
          status: 'pending',
          error_message: null,
          key_terms: [],
          risk_points: [],
          key_dates: []
        })
        .eq('contract_id', contractId)

      if (resetError) {
        throw new AppError('重置分析状态失败', 500, 'RESET_ERROR')
      }

      // 重定向到分析接口
      res.redirect(307, `/analysis/contract/${contractId}/analyze`)
    } catch (error) {
      throw error
    }
  })
)

/**
 * 取消分析
 */
router.post('/contract/:contractId/cancel', 
  authenticateToken,
  validateAnalysisRequest,
  asyncHandler(async (req, res) => {
    const { contractId } = req.params

    try {
      // 查找活跃的分析
      const activeAnalyses = aiAnalysisService.getActiveAnalysisStats()
      const userAnalyses = activeAnalyses.byUser[req.user.id] || 0

      if (userAnalyses === 0) {
        throw new AppError('没有正在进行的分析', 400, 'NO_ACTIVE_ANALYSIS')
      }

      // 更新数据库状态
      const { error: updateError } = await supabaseAdmin
        .from('contract_analyses')
        .update({
          status: 'cancelled',
          error_message: '用户取消分析'
        })
        .eq('contract_id', contractId)
        .eq('status', 'processing')

      if (updateError) {
        throw new AppError('取消分析失败', 500, 'CANCEL_ERROR')
      }

      res.json({
        success: true,
        message: '分析已取消'
      })
    } catch (error) {
      throw error
    }
  })
)

/**
 * 获取分析状态
 */
router.get('/contract/:contractId/status', 
  authenticateToken,
  validateAnalysisRequest,
  asyncHandler(async (req, res) => {
    const { contractId } = req.params

    // 获取数据库中的分析状态
    const { data: analysis, error } = await supabase
      .from('contract_analyses')
      .select('status, updated_at, error_message')
      .eq('contract_id', contractId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    // 获取内存中的分析状态（如果正在处理）
    const memoryStatus = aiAnalysisService.getAnalysisStatus(`${contractId}_${req.user.id}`)

    res.json({
      success: true,
      data: {
        contractId,
        database: {
          status: analysis?.status || 'pending',
          updated_at: analysis?.updated_at,
          error_message: analysis?.error_message
        },
        memory: memoryStatus ? {
          status: memoryStatus.status,
          startTime: memoryStatus.startTime,
          processingTime: Date.now() - memoryStatus.startTime
        } : null,
        system: aiAnalysisService.getHealthStatus()
      }
    })
  })
)

/**
 * 获取分析统计信息
 */
router.get('/stats', authenticateToken, asyncHandler(async (req, res) => {
  try {
    const { days = 30 } = req.query
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - parseInt(days))

    // 获取用户的合同分析统计
    const { data, error } = await supabase
      .from('contract_analyses')
      .select(`
        status,
        confidence_score,
        analysis_method,
        created_at,
        contracts!inner(user_id)
      `)
      .eq('contracts.user_id', req.user.id)
      .gte('created_at', startDate.toISOString())

    if (error) {
      throw new AppError('获取统计信息失败', 500, 'STATS_ERROR')
    }

    // 计算统计数据
    const stats = {
      period: `${days}天`,
      total: data.length,
      byStatus: {
        pending: data.filter(item => item.status === 'pending').length,
        processing: data.filter(item => item.status === 'processing').length,
        completed: data.filter(item => item.status === 'completed').length,
        failed: data.filter(item => item.status === 'failed').length,
        cancelled: data.filter(item => item.status === 'cancelled').length
      },
      byMethod: data.reduce((acc, item) => {
        const method = item.analysis_method || 'unknown'
        acc[method] = (acc[method] || 0) + 1
        return acc
      }, {}),
      avgConfidence: data
        .filter(item => item.confidence_score)
        .reduce((sum, item, _, filtered) => sum + item.confidence_score / filtered.length, 0).toFixed(2),
      dailyStats: calculateDailyStats(data),
      systemStats: aiAnalysisService.getActiveAnalysisStats()
    }

    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    throw error
  }
}))

/**
 * 获取AI模型信息
 */
router.get('/models', authenticateToken, asyncHandler(async (req, res) => {
  try {
    const healthStatus = aiAnalysisService.getHealthStatus()
    
    res.json({
      success: true,
      data: {
        available: healthStatus.availableStrategies,
        active: healthStatus.activeAnalyses,
        circuitBreaker: healthStatus.circuitBreaker,
        config: healthStatus.config,
        timestamp: new Date().toISOString()
      }
    })
  } catch (error) {
    throw error
  }
}))

/**
 * 健康检查
 */
router.get('/health', authenticateToken, asyncHandler(async (req, res) => {
  try {
    const healthStatus = aiAnalysisService.getHealthStatus()
    
    res.json({
      success: true,
      data: {
        status: healthStatus.circuitBreaker.state === 'closed' ? 'healthy' : 'degraded',
        strategies: healthStatus.availableStrategies,
        activeAnalyses: healthStatus.activeAnalyses,
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}))

/**
 * 重置熔断器
 */
router.post('/circuit-breaker/reset', authenticateToken, asyncHandler(async (req, res) => {
  try {
    // 这里可以添加管理员权限检查
    const healthStatus = aiAnalysisService.getHealthStatus()
    
    if (healthStatus.circuitBreaker.state !== 'closed') {
      // 重置熔断器逻辑需要在AIAnalysisService中实现
      res.json({
        success: true,
        message: '熔断器重置请求已处理',
        data: {
          previousState: healthStatus.circuitBreaker.state,
          timestamp: new Date().toISOString()
        }
      })
    } else {
      res.json({
        success: true,
        message: '熔断器状态正常，无需重置'
      })
    }
  } catch (error) {
    throw error
  }
}))

// === 辅助函数 ===

/**
 * 处理分析成功
 */
async function handleAnalysisSuccess(contractId, result) {
  try {
    if (!result.success) {
      throw new Error(result.error?.message || '分析失败')
    }

    const updateData = {
      status: 'completed',
      key_terms: result.data.key_terms || [],
      risk_points: result.data.risk_points || [],
      key_dates: result.data.key_dates || [],
      analysis_method: result.metadata.strategy,
      confidence_score: result.metadata.confidence,
      error_message: null
    }

    const { error: updateError } = await supabaseAdmin
      .from('contract_analyses')
      .update(updateData)
      .eq('contract_id', contractId)

    if (updateError) {
      throw new Error(`保存分析结果失败: ${updateError.message}`)
    }

    // 同步更新合同状态
    await supabaseAdmin
      .from('contracts')
      .update({ analysis_status: 'completed' })
      .eq('id', contractId)

    console.log(`分析完成: ${contractId}, 策略: ${result.metadata.strategy}`)

  } catch (error) {
    console.error(`处理分析结果失败: ${contractId}`, error)
    await handleAnalysisFailure(contractId, error)
  }
}

/**
 * 处理分析失败
 */
async function handleAnalysisFailure(contractId, error) {
  try {
    const errorData = {
      status: 'failed',
      error_message: error.message || '分析过程出现未知错误'
    }

    await supabaseAdmin
      .from('contract_analyses')
      .update(errorData)
      .eq('contract_id', contractId)

    // 同步更新合同状态
    await supabaseAdmin
      .from('contracts')
      .update({ analysis_status: 'failed' })
      .eq('id', contractId)

    console.error(`分析失败: ${contractId}`, error.message)

  } catch (dbError) {
    console.error(`更新失败状态也出错: ${contractId}`, dbError)
  }
}

/**
 * 计算每日统计
 */
function calculateDailyStats(data) {
  const dailyStats = {}
  
  data.forEach(item => {
    const date = new Date(item.created_at).toISOString().split('T')[0]
    if (!dailyStats[date]) {
      dailyStats[date] = {
        total: 0,
        completed: 0,
        failed: 0,
        pending: 0
      }
    }
    
    dailyStats[date].total++
    dailyStats[date][item.status]++
  })
  
  return Object.entries(dailyStats)
    .map(([date, stats]) => ({ date, ...stats }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7) // 最近7天
}

export default router