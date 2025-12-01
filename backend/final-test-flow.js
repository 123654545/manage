import axios from 'axios'

async function finalTestFlow() {
  const loginData = {
    email: 'contractowner@example.com',
    password: 'test123456'
  }

  try {
    console.log('🚀 开始最终测试流程...\n')

    // 1. 登录获取token
    const loginResponse = await axios.post('http://localhost:5001/auth/login', loginData)
    const token = loginResponse.data.data.token
    const authHeaders = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }

    console.log('✅ 1. 登录成功')

    // 2. 检查当前分析状态
    console.log('\n📋 2. 检查当前分析状态...')
    const statusResponse = await axios.get('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda', {
      headers: authHeaders
    })
    
    console.log('当前状态:', statusResponse.data.data.status)
    console.log('错误信息:', statusResponse.data.data.error_message || '无')

    // 3. 尝试启动分析
    console.log('\n🔄 3. 尝试启动分析...')
    try {
      const analyzeResponse = await axios.post('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda/analyze', {}, {
        headers: authHeaders
      })
      
      console.log('✅ 分析启动成功!')
      console.log('响应消息:', analyzeResponse.data.message)
      console.log('预计时间:', analyzeResponse.data.data.estimatedTime, '秒')
      
    } catch (analyzeError) {
      if (analyzeError.response?.status === 409) {
        console.log('❌ 409冲突错误: 分析正在进行中')
      } else {
        console.log('❌ 分析启动失败:', analyzeError.response?.status)
        console.log('错误信息:', analyzeError.response?.data)
      }
    }

    // 4. 等待分析完成
    console.log('\n⏳ 4. 等待分析完成...')
    await new Promise(resolve => setTimeout(resolve, 5000))

    // 5. 检查最终结果
    console.log('\n📊 5. 检查最终分析结果...')
    const finalResponse = await axios.get('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda', {
      headers: authHeaders
    })

    const finalData = finalResponse.data.data
    console.log('最终状态:', finalData.status)
    console.log('关键条款:', finalData.key_terms?.length || 0)
    console.log('风险点:', finalData.risk_points?.length || 0)
    console.log('关键日期:', finalData.key_dates?.length || 0)

    if (finalData.status === 'completed') {
      console.log('\n🎉 分析完成! 功能完全正常!')
      console.log('前端应该能正常显示分析结果。')
      
      if (finalData.key_terms && finalData.key_terms.length > 0) {
        console.log('\n📝 发现的关键条款:')
        finalData.key_terms.forEach((term, index) => {
          console.log(`${index + 1}. ${term.term}: ${term.value}`)
        })
      }
    } else if (finalData.status === 'processing') {
      console.log('\n⏳ 分析仍在进行中，请稍后检查')
    } else if (finalData.status === 'failed') {
      console.log('\n❌ 分析失败:', finalData.error_message)
    }

  } catch (error) {
    console.error('测试流程出错:', error.response?.data || error.message)
  }
}

finalTestFlow().catch(console.error)