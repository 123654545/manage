import { supabaseAdmin } from './config/database.js'
import bcrypt from 'bcryptjs'

async function createWorkingUser() {
  const userId = 'b88a664d-3647-4d4f-aadd-90424abaaa1b'  // 合同所属用户ID
  const email = 'contractowner@example.com'
  const password = 'test123456'

  console.log(`创建测试用户并测试API...\n`)

  try {
    // 删除可能存在的用户
    await supabaseAdmin
      .from('users')
      .delete()
      .eq('id', userId)

    // 密码加密
    const hashedPassword = await bcrypt.hash(password, 10)

    // 创建用户
    const { data: newUser, error } = await supabaseAdmin
      .from('users')
      .insert({
        id: userId,
        email: email,
        password_hash: hashedPassword,
        name: 'Contract Owner',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select('id, email, name')
      .single()

    if (error) {
      console.error('创建用户失败:', error)
      return
    }

    console.log('✅ 用户创建成功:')
    console.log('邮箱:', newUser.email)
    console.log('密码:', password)
    console.log('用户ID:', newUser.id)

    // 测试登录
    const loginData = {
      email: email,
      password: password
    }

    const loginResponse = await fetch('http://localhost:5001/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(loginData)
    })

    const loginResult = await loginResponse.json()
    
    if (loginResult.success) {
      console.log('\n✅ 登录成功!')
      console.log('Token获得，现在测试分析API...')
      
      // 测试分析API
      const analysisResponse = await fetch('http://localhost:5001/analysis/contract/42e9e0a7-0f75-4632-a865-fa8f46a69dda', {
        headers: {
          'Authorization': `Bearer ${loginResult.data.token}`,
          'Content-Type': 'application/json'
        }
      })

      const analysisResult = await analysisResponse.json()
      
      console.log('\n分析API响应:')
      console.log(JSON.stringify(analysisResult, null, 2))
      
      if (analysisResult.success) {
        console.log('\n🎉 问题已解决！分析API现在正常工作！')
      }

    } else {
      console.log('❌ 登录失败:', loginResult)
    }

  } catch (error) {
    console.error('操作过程出错:', error)
  }
}

createWorkingUser().catch(console.error)