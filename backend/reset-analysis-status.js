import { supabaseAdmin } from './config/database.js'

async function resetAnalysisStatus() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log(`重置合同 ${contractId} 的分析状态...\n`)

  try {
    // 重置分析状态为pending
    const { error } = await supabaseAdmin
      .from('contract_analyses')
      .update({
        status: 'pending',
        error_message: null,
        key_terms: [],
        risk_points: [],
        key_dates: []
      })
      .eq('contract_id', contractId)

    if (error) {
      console.error('重置分析状态失败:', error)
      return
    }

    console.log('✅ 分析状态已重置为pending')

    // 验证重置结果
    const { data: analysis } = await supabaseAdmin
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .single()

    if (analysis) {
      console.log('\n当前分析状态:')
      console.log('状态:', analysis.status)
      console.log('错误信息:', analysis.error_message)
      console.log('关键条款数量:', analysis.key_terms?.length || 0)
      console.log('风险点数量:', analysis.risk_points?.length || 0)
    }

  } catch (error) {
    console.error('重置过程出错:', error)
  }
}

resetAnalysisStatus().catch(console.error)