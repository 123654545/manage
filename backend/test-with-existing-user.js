import axios from 'axios'

async function testWithExistingUser() {
  try {
    console.log('尝试使用现有用户登录...\n')

    // 使用最后一个测试用户登录
    const loginData = {
      email: '1234567890@qq.com',  // 现有用户
      password: '123456'           // 假设密码
    }

    const response = await axios.post('http://localhost:5001/auth/login', loginData)
    
    console.log('✅ 登录成功!')
    console.log('Token:', response.data.data.token)
    
    // 使用获得的token测试分析API
    const token = response.data.data.token
    const authHeaders = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }

    console.log('\n测试分析API...')
    
    try {
      const analysisResponse = await axios.get('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda', {
        headers: authHeaders
      })

      console.log('✅ 分析API调用成功!')
      console.log('分析数据:', JSON.stringify(analysisResponse.data, null, 2))
      
    } catch (analysisError) {
      if (analysisError.response) {
        console.log(`分析API错误: ${analysisError.response.status}`)
        console.log('错误信息:', analysisError.response.data)
      } else {
        console.log('分析API网络错误:', analysisError.message)
      }
    }

  } catch (error) {
    console.log('❌ 登录失败:', error.response?.data || error.message)
  }
}

testWithExistingUser().catch(console.error)