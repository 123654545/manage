// 检查密码哈希问题
import { createClient } from '@supabase/supabase-js'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

console.log('🔍 检查密码哈希问题')
console.log('===================')

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

async function checkPasswordHash() {
  try {
    console.log('\n👥 检查用户密码哈希...')
    
    // 获取第一个用户的信息
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email, password_hash')
      .eq('email', 'test@example.com')
      .single()
    
    if (userError || !user) {
      console.error('❌ 未找到测试用户:', userError?.message)
      return
    }
    
    console.log('✅ 找到用户:', user.email)
    console.log('密码哈希长度:', user.password_hash?.length || 0)
    
    // 测试密码验证
    const testPasswords = ['12345678', 'password', '123456', 'admin']
    
    for (const testPwd of testPasswords) {
      try {
        const isValid = await bcrypt.compare(testPwd, user.password_hash)
        console.log(`密码 "${testPwd}": ${isValid ? '✅ 正确' : '❌ 错误'}`)
      } catch (error) {
        console.log(`密码 "${testPwd}": ❌ 验证失败 - ${error.message}`)
      }
    }
    
    // 创建一个新的测试用户
    console.log('\n🔧 创建新的测试用户...')
    const newPassword = 'test123'
    const newPasswordHash = await bcrypt.hash(newPassword, 10)
    
    const { data: newUser, error: createError } = await supabase
      .from('users')
      .insert({
        email: 'newuser@test.com',
        password_hash: newPasswordHash
      })
      .select()
      .single()
    
    if (createError) {
      console.error('❌ 创建新用户失败:', createError.message)
    } else {
      console.log('✅ 新用户创建成功:', newUser.email)
      
      // 测试新用户密码
      const isNewValid = await bcrypt.compare(newPassword, newPasswordHash)
      console.log(`新用户密码验证: ${isNewValid ? '✅ 正确' : '❌ 错误'}`)
    }
    
    console.log('\n🧪 直接测试登录API...')
    
    // 测试新用户登录
    const newLoginResponse = await fetch('http://localhost:5001/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'newuser@test.com',
        password: 'test123'
      })
    })
    
    if (newLoginResponse.ok) {
      console.log('✅ 新用户登录成功')
      const result = await newLoginResponse.json()
      console.log('返回token:', result.data?.token ? '✅ 有token' : '❌ 无token')
    } else {
      console.error('❌ 新用户登录失败:', newLoginResponse.status)
      const errorText = await newLoginResponse.text()
      console.error('错误详情:', errorText)
    }
    
  } catch (error) {
    console.error('❌ 检查过程中发生错误:', error.message)
  }
}

// 运行检查
checkPasswordHash().then(() => {
  console.log('\n🎯 检查完成！')
  console.log('===================')
  
  console.log('\n💡 可用的测试账号:')
  console.log('1. newuser@test.com / test123 (新创建)')
  console.log('2. 其他已有用户 (密码需要测试)')
})