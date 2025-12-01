// 创建演示用户账号
import { createClient } from '@supabase/supabase-js'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

console.log('🔧 创建演示用户账号')
console.log('==================')

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

async function createDemoUsers() {
  try {
    const demoUsers = [
      { email: 'admin@demo.com', password: 'admin123', role: '管理员' },
      { email: 'user@demo.com', password: 'user123', role: '普通用户' },
      { email: 'test@demo.com', password: 'test123', role: '测试用户' },
      { email: 'demo@demo.com', password: 'demo123', role: '演示账号' }
    ]
    
    for (const user of demoUsers) {
      console.log(`\n📧 创建用户: ${user.email}`)
      
      // 检查用户是否已存在
      const { data: existingUser, error: checkError } = await supabase
        .from('users')
        .select('email')
        .eq('email', user.email)
        .maybeSingle()
      
      if (existingUser) {
        console.log(`⚠️ 用户 ${user.email} 已存在，跳过创建`)
        continue
      }
      
      // 加密密码
      const passwordHash = await bcrypt.hash(user.password, 10)
      
      // 创建用户
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert({
          email: user.email,
          password_hash: passwordHash
        })
        .select()
        .single()
      
      if (createError) {
        console.error(`❌ 创建用户失败: ${createError.message}`)
      } else {
        console.log(`✅ 用户创建成功: ${newUser.email}`)
        
        // 测试登录
        const loginResponse = await fetch('http://localhost:5001/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: user.email,
            password: user.password
          })
        })
        
        if (loginResponse.ok) {
          console.log(`✅ 登录测试成功`)
        } else {
          console.log(`❌ 登录测试失败`)
        }
      }
    }
    
    console.log('\n🎯 演示账号创建完成！')
    console.log('==================')
    console.log('可用的登录账号:')
    demoUsers.forEach(user => {
      console.log(`📧 ${user.email} / ${user.password} (${user.role})`)
    })
    console.log('📧 newuser@test.com / test123 (之前创建的测试账号)')
    
  } catch (error) {
    console.error('❌ 创建过程中发生错误:', error.message)
  }
}

// 运行创建
createDemoUsers()