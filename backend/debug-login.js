// 详细调试登录问题
console.log('🔍 详细调试登录问题')
console.log('==================')

async function debugLogin() {
  try {
    console.log('\n📋 步骤1: 检查后端服务状态...')
    
    // 检查后端是否正常运行
    try {
      const healthResponse = await fetch('http://localhost:5001/health')
      if (healthResponse.ok) {
        console.log('✅ 后端服务正常运行')
      } else {
        console.error('❌ 后端服务异常:', healthResponse.status)
        return
      }
    } catch (error) {
      console.error('❌ 无法连接后端服务:', error.message)
      return
    }
    
    console.log('\n📋 步骤2: 测试登录接口可访问性...')
    
    // 测试登录接口是否存在
    try {
      const optionsResponse = await fetch('http://localhost:5001/auth/login', {
        method: 'OPTIONS'
      })
      console.log('✅ 登录接口可访问:', optionsResponse.status)
    } catch (error) {
      console.error('❌ 登录接口不可访问:', error.message)
      return
    }
    
    console.log('\n📋 步骤3: 测试具体登录请求...')
    
    // 测试具体的登录请求
    const loginData = {
      email: 'admin@demo.com',
      password: 'admin123'
    }
    
    console.log('请求数据:', JSON.stringify(loginData, null, 2))
    
    const loginResponse = await fetch('http://localhost:5001/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(loginData)
    })
    
    console.log('响应状态:', loginResponse.status, loginResponse.statusText)
    console.log('响应头:', Object.fromEntries(loginResponse.headers.entries()))
    
    const responseText = await loginResponse.text()
    console.log('响应内容:', responseText)
    
    // 尝试解析JSON
    try {
      const responseData = JSON.parse(responseText)
      console.log('解析后的响应:', JSON.stringify(responseData, null, 2))
    } catch (parseError) {
      console.log('响应不是有效的JSON格式')
    }
    
    console.log('\n📋 步骤4: 检查数据库中的用户...')
    
    // 检查数据库中的用户数据
    const { createClient } = await import('@supabase/supabase-js')
    const { default: dotenv } = await import('dotenv')
    dotenv.config()
    
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY
    )
    
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('email', 'admin@demo.com')
      .single()
    
    if (userError) {
      console.error('❌ 查询用户失败:', userError.message)
    } else {
      console.log('✅ 找到用户:', user.email)
      console.log('密码哈希长度:', user.password_hash?.length || 0)
      console.log('密码哈希前缀:', user.password_hash?.substring(0, 10) || 'null')
      
      // 测试密码验证
      const { default: bcrypt } = await import('bcryptjs')
      try {
        const isValid = await bcrypt.compare('admin123', user.password_hash)
        console.log('密码验证结果:', isValid ? '✅ 正确' : '❌ 错误')
      } catch (bcryptError) {
        console.error('密码验证失败:', bcryptError.message)
      }
    }
    
    console.log('\n📋 步骤5: 检查服务器日志...')
    console.log('请查看后端控制台的日志输出，看是否有错误信息')
    
  } catch (error) {
    console.error('❌ 调试过程中发生错误:', error.message)
    console.error('错误堆栈:', error.stack)
  }
}

// 运行调试
debugLogin().then(() => {
  console.log('\n🎯 调试完成！')
  console.log('==================')
})