import { supabaseAdmin } from './config/database.js'
import bcrypt from 'bcryptjs'

async function createTestUser() {
  const userId = 'b88a664d-3647-4d4f-aadd-90424abaaa1b'
  const email = 'testuser@example.com'
  const password = 'testpassword123'

  console.log(`创建测试用户: ${email}\n`)

  try {
    // 检查用户是否已存在
    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('id, email')
      .eq('email', email)
      .single()

    if (existingUser) {
      console.log('用户已存在，跳过创建')
      return existingUser
    }

    // 密码加密
    const hashedPassword = await bcrypt.hash(password, 10)

    // 创建用户
    const { data: newUser, error } = await supabaseAdmin
      .from('users')
      .insert({
        id: userId,
        email: email,
        password: hashedPassword,
        name: 'Test User',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select('id, email, name')
      .single()

    if (error) {
      console.error('创建用户失败:', error)
      return null
    }

    console.log('✅ 用户创建成功:')
    console.log('邮箱:', newUser.email)
    console.log('密码:', password)
    console.log('用户ID:', newUser.id)

    return newUser

  } catch (error) {
    console.error('创建用户过程出错:', error)
    return null
  }
}

createTestUser().catch(console.error)