import { supabaseAdmin } from './config/database.js'

async function resetAnalysisState() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log('重置分析状态为pending，允许重新分析...\n')

  try {
    // 将分析状态从completed重置为pending，并清理processing状态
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
      console.error('重置状态失败:', error)
      return
    }

    console.log('✅ 分析状态已重置为pending')

    // 验证重置结果
    const { data: analysis } = await supabaseAdmin
      .from('contract_analyses')
      .select('status')
      .eq('contract_id', contractId)
      .single()

    if (analysis && analysis.status === 'pending') {
      console.log('\n✅ 状态验证成功!')
      console.log('当前状态:', analysis.status)
      console.log('\n🎉 前端现在应该能够重新发起分析请求!')
      console.log('请刷新页面并尝试重新分析合同。')
    }

  } catch (error) {
    console.error('重置过程出错:', error)
  }
}

resetAnalysisState().catch(console.error)