import { supabaseAdmin } from './config/database.js'

async function manualAnalysisTest() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log('手动执行合同分析测试...\n')

  try {
    // 1. 获取合同信息
    console.log('1. 获取合同信息...')
    const { data: contract, error: contractError } = await supabaseAdmin
      .from('contracts')
      .select('*')
      .eq('id', contractId)
      .single()

    if (contractError || !contract) {
      console.error('合同不存在:', contractError)
      return
    }

    console.log('✅ 合同信息获取成功:')
    console.log('标题:', contract.title)
    console.log('文本长度:', contract.extracted_text?.length || 0)
    console.log('分析状态:', contract.analysis_status)

    // 2. 检查分析记录
    console.log('\n2. 检查分析记录...')
    const { data: analysis, error: analysisError } = await supabaseAdmin
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (analysisError && analysisError.code !== 'PGRST116') {
      console.error('查询分析记录失败:', analysisError)
      return
    }

    if (!analysis) {
      console.log('没有分析记录')
    } else {
      console.log('✅ 分析记录存在:')
      console.log('状态:', analysis.status)
      console.log('错误信息:', analysis.error_message)
    }

    // 3. 执行模拟分析
    console.log('\n3. 执行模拟分析...')
    
    // 导入分析函数
    const { simulateAnalysis } = await import('./routes/analysis.js')
    
    if (!contract.extracted_text || contract.extracted_text.trim().length === 0) {
      console.error('❌ 合同文本为空，无法分析')
      return
    }

    const result = await simulateAnalysis(contract.extracted_text, contract.title)
    
    console.log('✅ 模拟分析完成:')
    console.log('关键条款数量:', result.data?.key_terms?.length || 0)
    console.log('风险点数量:', result.data?.risk_points?.length || 0)
    console.log('关键日期数量:', result.data?.key_dates?.length || 0)

    // 4. 更新数据库
    console.log('\n4. 更新分析结果到数据库...')
    
    const updateData = {
      key_terms: result.data?.key_terms || [],
      risk_points: result.data?.risk_points || [],
      key_dates: result.data?.key_dates || [],
      status: 'completed',
      error_message: null,
      completed_at: new Date().toISOString()
    }

    const { error: updateError } = await supabaseAdmin
      .from('contract_analyses')
      .update(updateData)
      .eq('contract_id', contractId)

    if (updateError) {
      console.error('❌ 更新分析结果失败:', updateError)
    } else {
      console.log('✅ 分析结果已保存到数据库')
    }

    // 5. 验证最终结果
    console.log('\n5. 验证最终分析结果...')
    const { data: finalAnalysis } = await supabaseAdmin
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .single()

    if (finalAnalysis) {
      console.log('最终状态:', finalAnalysis.status)
      console.log('关键条款:', finalAnalysis.key_terms?.length || 0)
      console.log('风险点:', finalAnalysis.risk_points?.length || 0)
      console.log('错误信息:', finalAnalysis.error_message)
      
      if (finalAnalysis.status === 'completed') {
        console.log('\n🎉 合同分析成功完成！')
        console.log('前端应该能正常显示分析结果了！')
      }
    }

  } catch (error) {
    console.error('手动分析测试出错:', error)
  }
}

manualAnalysisTest().catch(console.error)