// 检查登录问题的调试脚本
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

console.log('🔍 检查登录相关问题')
console.log('===================')

// 创建Supabase客户端
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

async function checkLoginIssue() {
  try {
    console.log('\n📋 步骤1: 检查数据库连接...')
    
    // 测试数据库连接
    const { data: connectionTest, error: connectionError } = await supabase
      .from('users')
      .select('id')
      .limit(1)
    
    if (connectionError) {
      console.error('❌ 数据库连接失败:', connectionError.message)
      return
    } else {
      console.log('✅ 数据库连接正常')
    }
    
    console.log('\n👥 步骤2: 检查现有用户...')
    
    // 查看所有用户
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email, created_at')
    
    if (usersError) {
      console.error('❌ 查询用户失败:', usersError.message)
      return
    }
    
    if (!users || users.length === 0) {
      console.log('⚠️ 数据库中没有用户，需要先创建用户')
      
      // 创建一个测试用户
      console.log('\n🔧 创建测试用户...')
      const bcrypt = await import('bcryptjs')
      
      const passwordHash = await bcrypt.hash('12345678', 10)
      
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert({
          email: 'test@example.com',
          password_hash: passwordHash
        })
        .select()
        .single()
      
      if (createError) {
        console.error('❌ 创建测试用户失败:', createError.message)
      } else {
        console.log('✅ 测试用户创建成功:')
        console.log(`   邮箱: ${newUser.email}`)
        console.log(`   密码: 12345678`)

      }
    } else {
      console.log(`✅ 找到 ${users.length} 个用户:`)
      users.forEach((user, index) => {
        console.log(`${index + 1}. ${user.email}`)
      })
    }
    
    console.log('\n🔑 步骤3: 测试登录API...')
    
    // 测试登录API
    const loginResponse = await fetch('http://localhost:5001/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'test@example.com',
        password: '12345678'
      })
    })
    
    if (loginResponse.ok) {
      const loginResult = await loginResponse.json()
      console.log('✅ 登录API测试成功')
      console.log('返回数据:', JSON.stringify(loginResult, null, 2))
    } else {
      console.error('❌ 登录API测试失败:', loginResponse.status, loginResponse.statusText)
      const errorText = await loginResponse.text()
      console.error('错误详情:', errorText)
    }
    
  } catch (error) {
    console.error('❌ 检查过程中发生错误:', error.message)
  }
}

// 运行检查
checkLoginIssue().then(() => {
  console.log('\n🎯 检查完成！')
  console.log('===================')
  
  console.log('\n💡 解决方案建议:')
  console.log('1. 如果没有用户，使用上面的测试用户登录')
  console.log('2. 如果API失败，检查后端服务是否正常运行')
  console.log('3. 如果数据库问题，检查Supabase配置')
  
  console.log('\n🔧 测试登录信息:')
  console.log('邮箱: test@example.com')
  console.log('密码: 12345678')
})