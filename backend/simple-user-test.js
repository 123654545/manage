import { supabaseAdmin } from './config/database.js'
import bcrypt from 'bcryptjs'

async function simpleUserTest() {
  const userId = 'b88a664d-3647-4d4f-aadd-90424abaaa1b'
  const email = 'contractowner@example.com'
  const password = 'test123456'

  try {
    // 删除可能存在的用户
    await supabaseAdmin
      .from('users')
      .delete()
      .eq('id', userId)

    // 密码加密
    const hashedPassword = await bcrypt.hash(password, 10)

    // 创建用户（只包含必需字段）
    const { data: newUser, error } = await supabaseAdmin
      .from('users')
      .insert({
        id: userId,
        email: email,
        password_hash: hashedPassword
      })
      .select('id, email')
      .single()

    if (error) {
      console.error('创建用户失败:', error)
      return
    }

    console.log('✅ 用户创建成功:')
    console.log('邮箱:', email)
    console.log('密码:', password)

    // 测试登录
    const loginResponse = await fetch('http://localhost:5001/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })

    const loginResult = await loginResponse.json()
    
    if (loginResult.success) {
      console.log('✅ 登录成功!')
      
      // 测试分析API
      const analysisResponse = await fetch('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda', {
        headers: {
          'Authorization': `Bearer ${loginResult.data.token}`,
          'Content-Type': 'application/json'
        }
      })

      const analysisResult = await analysisResponse.json()
      
      console.log('\n🎉 分析API测试结果:')
      console.log('状态码:', analysisResponse.status)
      console.log('响应:', JSON.stringify(analysisResult, null, 2))
      
      if (analysisResult.success) {
        console.log('\n✅ 问题已完全解决！')
        console.log('合同分析功能现在正常工作！')
      }

    } else {
      console.log('❌ 登录失败:', loginResult)
    }

  } catch (error) {
    console.error('操作过程出错:', error)
  }
}

simpleUserTest().catch(console.error)