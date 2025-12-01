import { supabaseAdmin } from './config/database.js'

async function checkUsers() {
  console.log('检查数据库中的用户...\n')

  const { data: users, error } = await supabaseAdmin
    .from('users')
    .select('id, email, created_at')
    .order('created_at', { ascending: false })
    .limit(5)

  if (error) {
    console.error('查询用户失败:', error)
    return
  }

  console.log(`数据库中共有 ${users?.length || 0} 个用户:\n`)
  
  if (users && users.length > 0) {
    users.forEach((user, index) => {
      console.log(`${index + 1}. 用户ID: ${user.id}`)
      console.log(`   邮箱: ${user.email}`)
      console.log(`   创建时间: ${user.created_at}`)
      console.log('')
    })
  } else {
    console.log('数据库中没有用户')
  }
}

checkUsers().catch(console.error)