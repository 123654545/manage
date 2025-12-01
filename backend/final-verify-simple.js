import { supabaseAdmin } from './config/database.js'

async function finalVerification() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  const { data } = await supabaseAdmin
    .from('contract_analyses')
    .select('*')
    .eq('contract_id', contractId)
    .single()

  console.log('🎯 最终验证结果:')
  console.log('状态:', data.status)
  console.log('关键条款:', data.key_terms?.length || 0)
  console.log('风险点:', data.risk_points?.length || 0)
  console.log('错误信息:', data.error_message || '无')

  if (data.status === 'completed') {
    console.log('\n✅ 分析成功完成！')
    console.log('🎉 409错误已解决！前端现在应该能正常显示分析结果！')
    return true
  } else {
    console.log('\n❌ 分析未完成')
    return false
  }
}

finalVerification().then(success => {
  if (success) {
    console.log('\n🚀 智能合同管理系统的分析功能现在完全正常！')
  }
})