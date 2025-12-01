// 模拟前端登录请求
console.log('🌐 模拟前端登录请求')
console.log('==================')

async function testFrontendLogin() {
  try {
    console.log('\n📋 步骤1: 模拟前端登录请求...')
    
    // 完全模拟前端的请求格式
    const loginData = {
      email: 'admin@demo.com',
      password: 'admin123'
    }
    
    // 模拟前端的headers
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Origin': 'http://localhost:3000',
      'Referer': 'http://localhost:3000/login'
    }
    
    console.log('请求URL:', 'http://localhost:5001/auth/login')
    console.log('请求方法:', 'POST')
    console.log('请求头:', JSON.stringify(headers, null, 2))
    console.log('请求体:', JSON.stringify(loginData, null, 2))
    
    const response = await fetch('http://localhost:5001/auth/login', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(loginData)
    })
    
    console.log('\n📊 响应详情:')
    console.log('状态码:', response.status)
    console.log('状态文本:', response.statusText)
    console.log('响应头:')
    
    response.headers.forEach((value, name) => {
      console.log(`  ${name}: ${value}`)
    })
    
    const responseText = await response.text()
    console.log('\n响应内容:')
    console.log(responseText)
    
    // 尝试解析响应
    try {
      const responseData = JSON.parse(responseText)
      console.log('\n解析后的响应数据:')
      console.log(JSON.stringify(responseData, null, 2))
      
      if (responseData.success) {
        console.log('\n✅ 登录成功!')
        console.log('Token:', responseData.data?.token ? '存在' : '不存在')
        console.log('用户信息:', responseData.data?.user ? '存在' : '不存在')
      } else {
        console.log('\n❌ 登录失败:', responseData.message)
      }
    } catch (parseError) {
      console.log('\n❌ 响应不是有效的JSON格式')
    }
    
    console.log('\n📋 步骤2: 检查服务器日志...')
    console.log('请检查后端控制台的实时日志输出')
    console.log('如果有错误信息，请查看具体内容')
    
    console.log('\n📋 步骤3: 测试其他账号...')
    
    // 测试其他账号
    const testAccounts = [
      { email: 'user@demo.com', password: 'user123' },
      { email: 'test@demo.com', password: 'test123' },
      { email: 'demo@demo.com', password: 'demo123' }
    ]
    
    for (const account of testAccounts) {
      console.log(`\n🧪 测试账号: ${account.email}`)
      
      const testResponse = await fetch('http://localhost:5001/auth/login', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(account)
      })
      
      if (testResponse.ok) {
        console.log('✅ 登录成功')
      } else {
        console.log('❌ 登录失败:', testResponse.status)
        const errorText = await testResponse.text()
        console.log('错误信息:', errorText.substring(0, 100))
      }
    }
    
  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error.message)
    console.error('错误堆栈:', error.stack)
  }
}

// 运行测试
testFrontendLogin().then(() => {
  console.log('\n🎯 测试完成！')
  console.log('==================')
  
  console.log('\n💡 如果还是登录失败，请检查:')
  console.log('1. 后端控制台的实时日志')
  console.log('2. 网络请求是否有其他错误')
  console.log('3. 数据库连接是否正常')
  console.log('4. JWT_SECRET 环境变量是否设置')
})