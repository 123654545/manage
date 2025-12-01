import { supabaseAdmin } from './config/database.js'

async function quickFixAnalysis() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log('🔧 快速修复分析功能...\n')

  try {
    // 1. 检查当前状态
    const { data: analysis, error: checkError } = await supabaseAdmin
      .from('contract_analyses')
      .select('id, status, error_message, key_terms, risk_points')
      .eq('contract_id', contractId)
      .single()

    if (checkError) {
      console.error('查询分析记录失败:', checkError)
      return
    }

    console.log('当前分析状态:', analysis.status)
    console.log('错误信息:', analysis.error_message || '无')
    console.log('关键条款数量:', analysis.key_terms?.length || 0)
    console.log('风险点数量:', analysis.risk_points?.length || 0)

    // 2. 根据状态执行修复
    let updateData = {}

    if (analysis.status === 'processing') {
      console.log('\n🔄 状态为processing，重置为pending...')
      updateData = {
        status: 'pending',
        error_message: null
      }
    } else if (analysis.status === 'failed' || analysis.error_message) {
      console.log('\n❌ 状态为failed，重置为pending...')
      updateData = {
        status: 'pending',
        error_message: null,
        key_terms: [],
        risk_points: [],
        key_dates: []
      }
    } else if (analysis.status === 'completed') {
      console.log('\n✅ 状态为completed，保留当前结果')
      console.log('前端应该能正常显示分析结果')
      console.log('如需重新分析，请在界面上点击"重新分析"按钮')
      return
    } else {
      console.log('\n🔧 状态为pending，保持当前状态')
      return
    }

    // 3. 执行更新
    if (Object.keys(updateData).length > 0) {
      const { error: updateError } = await supabaseAdmin
        .from('contract_analyses')
        .update(updateData)
        .eq('contract_id', contractId)

      if (updateError) {
        console.error('更新失败:', updateError)
        return
      }

      console.log('✅ 状态已更新')
    }

    // 4. 最终验证
    const { data: finalAnalysis } = await supabaseAdmin
      .from('contract_analyses')
      .select('status, error_message')
      .eq('contract_id', contractId)
      .single()

    console.log('\n🎯 最终状态:', finalAnalysis.status)
    console.log('🎉 修复完成！前端现在应该能正常工作')

  } catch (error) {
    console.error('快速修复出错:', error)
  }
}

quickFixAnalysis().catch(console.error)