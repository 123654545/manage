import axios from 'axios'

async function testHealthEndpoint() {
  try {
    console.log('测试健康检查端点（不需要认证）...\n')
    
    const response = await axios.get('http://localhost:5001/health')
    console.log('✅ 健康检查成功!')
    console.log('响应:', response.data)

  } catch (error) {
    console.log('❌ 健康检查失败:', error.message)
  }

  try {
    console.log('\n测试分析路由是否正常加载...')
    
    // 测试分析模型信息端点（需要认证，但可以测试路由是否加载）
    const response = await axios.get('http://localhost:5001/analysis/model-info', {
      headers: {
        'Authorization': 'Bearer test-token'
      }
    })
    console.log('✅ 分析路由正常加载!')
    
  } catch (error) {
    if (error.response && error.response.status === 403) {
      console.log('✅ 分析路由正常加载（认证正常工作）')
    } else {
      console.log('❌ 分析路由问题:', error.message)
    }
  }
}

testHealthEndpoint().catch(console.error)