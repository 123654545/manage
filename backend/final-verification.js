import { supabaseAdmin } from './config/database.js'

async function finalVerification() {
  const contractId = '42e9e0a7-0f75-4632-a865-fa8f46a69dda'
  
  console.log('最终验证分析结果...\n')

  try {
    // 1. 检查分析记录
    const { data: analysis, error } = await supabaseAdmin
      .from('contract_analyses')
      .select('*')
      .eq('contract_id', contractId)
      .single()

    if (error) {
      console.error('查询分析记录失败:', error)
      return
    }

    console.log('📋 分析记录详情:')
    console.log('ID:', analysis.id)
    console.log('状态:', analysis.status)
    console.log('错误信息:', analysis.error_message)
    console.log('关键条款数量:', analysis.key_terms?.length || 0)
    console.log('风险点数量:', analysis.risk_points?.length || 0)
    console.log('关键日期数量:', analysis.key_dates?.length || 0)
    console.log('分析方式:', analysis.analysis_method)
    console.log('置信度:', analysis.confidence_score)

    if (analysis.status === 'completed') {
      console.log('\n✅ 分析已完成！')
      
      // 显示第一个关键条款
      if (analysis.key_terms && analysis.key_terms.length > 0) {
        console.log('\n📝 关键条款示例:')
        console.log(JSON.stringify(analysis.key_terms[0], null, 2))
      }

      // 显示第一个风险点
      if (analysis.risk_points && analysis.risk_points.length > 0) {
        console.log('\n⚠️ 风险点示例:')
        console.log(JSON.stringify(analysis.risk_points[0], null, 2))
      }

      console.log('\n🎉 前端应该能正常显示分析结果了！')
      
    } else {
      console.log('\n❌ 分析状态异常:', analysis.status)
    }

    // 2. 测试API访问
    console.log('\n2. 测试API访问...')
    
    try {
      // 创建测试用户（如果需要）
      const tokenResponse = await fetch('http://localhost:5001/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'contractowner@example.com',
          password: 'test123456'
        })
      })

      if (tokenResponse.ok) {
        const tokenData = await tokenResponse.json()
        const token = tokenData.data.token

        // 测试分析API
        const apiResponse = await fetch(`http://localhost:5001/analysis/contract/${contractId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })

        const apiData = await apiResponse.json()
        
        console.log('API状态码:', apiResponse.status)
        console.log('API成功:', apiData.success)
        
        if (apiData.success) {
          console.log('API数据状态:', apiData.data.status)
          console.log('API关键条款:', apiData.data.key_terms?.length || 0)
          console.log('API风险点:', apiData.data.risk_points?.length || 0)
          
          if (apiData.data.status === 'completed') {
            console.log('\n🚀 API测试成功！前端可以正常获取分析结果！')
          }
        }
      }
    } catch (apiError) {
      console.log('API测试失败:', apiError.message)
    }

  } catch (error) {
    console.error('验证过程出错:', error)
  }
}

finalVerification().catch(console.error)