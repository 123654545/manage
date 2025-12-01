import axios from 'axios'

async function debugAnalysisProcess() {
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

    console.log('1. 登录成功，开始分析测试...\n')

    // 启动分析
    console.log('2. 启动合同分析...')
    const analyzeResponse = await axios.post('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda/analyze', {}, {
      headers: authHeaders
    })

    console.log('分析启动响应:', JSON.stringify(analyzeResponse.data, null, 2))

    // 等待几秒钟
    console.log('\n3. 等待分析完成...')
    await new Promise(resolve => setTimeout(resolve, 3000))

    // 检查分析结果
    console.log('\n4. 检查分析结果...')
    const resultResponse = await axios.get('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda', {
      headers: authHeaders
    })

    console.log('分析结果:', JSON.stringify(resultResponse.data, null, 2))

    if (resultResponse.data.data.status === 'failed') {
      console.log('\n❌ 分析失败，错误信息:', resultResponse.data.data.error_message)
    } else if (resultResponse.data.data.status === 'completed') {
      console.log('\n✅ 分析成功完成!')
      console.log('关键条款数量:', resultResponse.data.data.key_terms?.length || 0)
      console.log('风险点数量:', resultResponse.data.data.risk_points?.length || 0)
    }

  } catch (error) {
    console.error('调试过程出错:', error.response?.data || error.message)
  }
}

debugAnalysisProcess().catch(console.error)