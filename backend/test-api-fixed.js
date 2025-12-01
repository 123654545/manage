import axios from 'axios'

async function testAPI() {
  const baseURL = 'http://localhost:5001'
  
  // 模拟用户token（如果需要的话）
  const headers = {
    'Authorization': 'Bearer test-token',
    'Content-Type': 'application/json'
  }

  try {
    console.log('测试获取合同分析结果...\n')

    // 测试获取合同分析结果
    const response = await axios.get(`${baseURL}/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda`, {
      headers: headers
    })

    console.log('✅ API调用成功!')
    console.log('响应数据:', JSON.stringify(response.data, null, 2))

  } catch (error) {
    if (error.response) {
      console.log('❌ API错误:', error.response.status)
      console.log('错误信息:', error.response.data)
    } else {
      console.log('❌ 网络错误:', error.message)
    }
  }
}

testAPI().catch(console.error)