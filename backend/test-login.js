import axios from 'axios'

async function testLogin() {
  try {
    console.log('测试用户登录...\n')

    // 使用测试用户登录
    const loginData = {
      email: 'admin@example.com',  // 假设的管理员邮箱
      password: 'admin123'        // 假设的密码
    }

    const response = await axios.post('http://localhost:5001/auth/login', loginData)
    
    console.log('✅ 登录成功!')
    console.log('Token:', response.data.data.token)
    console.log('用户信息:', response.data.data.user)

    // 使用获得的token测试分析API
    const token = response.data.data.token
    const authHeaders = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }

    console.log('\n测试分析API...')
    const analysisResponse = await axios.get('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda', {
      headers: authHeaders
    })

    console.log('✅ 分析API调用成功!')
    console.log('分析数据:', JSON.stringify(analysisResponse.data, null, 2))

  } catch (error) {
    if (error.response) {
      console.log('❌ 错误:', error.response.status)
      console.log('错误信息:', error.response.data)
    } else {
      console.log('❌ 网络错误:', error.message)
    }
  }
}

testLogin().catch(console.error)