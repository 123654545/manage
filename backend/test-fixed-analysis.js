import axios from 'axios'

async function testFixedAnalysis() {
  const loginData = {
    email: 'contractowner@example.com',
    password: 'test123456'
  }

  try {
    // 登录获取token
    const loginResponse = await axios.post('http://localhost:5001/auth/login', loginData)
    const token = loginResponse.data.data.token
    const authHeaders = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }

    console.log('✅ 登录成功，测试分析API修复...\n')

    // 测试启动分析
    console.log('1. 测试启动分析...')
    try {
      const analyzeResponse = await axios.post('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda/analyze', {}, {
        headers: authHeaders
      })
      
      console.log('✅ 分析启动成功!')
      console.log('响应:', JSON.stringify(analyzeResponse.data, null, 2))
      
    } catch (analyzeError) {
      console.log('❌ 分析启动失败:', analyzeError.response?.status)
      console.log('错误信息:', analyzeError.response?.data)
      
      if (analyzeError.response?.status === 409) {
        console.log('⚠️ 409错误仍然存在，检查分析状态...')
        
        // 检查当前分析状态
        const statusResponse = await axios.get('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda', {
          headers: authHeaders
        })
        
        console.log('当前分析状态:', statusResponse.data.data.status)
      }
    }

    // 等待几秒钟
    await new Promise(resolve => setTimeout(resolve, 2000))

    // 检查最终状态
    console.log('\n2. 检查最终分析状态...')
    const resultResponse = await axios.get('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda', {
      headers: authHeaders
    })

    console.log('✅ 获取分析结果成功!')
    console.log('最终状态:', resultResponse.data.data.status)
    console.log('关键条款:', resultResponse.data.data.key_terms?.length || 0)
    console.log('风险点:', resultResponse.data.data.risk_points?.length || 0)

    if (resultResponse.data.data.status === 'completed') {
      console.log('\n🎉 分析功能完全正常！')
    }

  } catch (error) {
    console.error('测试过程出错:', error.response?.data || error.message)
  }
}

testFixedAnalysis().catch(console.error)