console.log('🎯 企业级AI分析功能演示')
console.log('==================================')

// 演示系统监控功能
async function demonstrateSystemMonitoring() {
  try {
    console.log('\n🔍 系统服务状态检查...')
    
    // 检查后端健康状态
    try {
      const healthResponse = await fetch('http://localhost:5001/health')
      if (healthResponse.ok) {
        console.log('✅ 后端服务正常运行 (端口 5001)')
      } else {
        console.log('❌ 后端服务异常')
      }
    } catch (error) {
      console.log('❌ 无法连接后端服务')
    }
    
    // 检查前端服务
    try {
      const frontendResponse = await fetch('http://localhost:3000')
      if (frontendResponse.ok) {
        console.log('✅ 前端服务正常运行 (端口 3000)')
      } else {
        console.log('❌ 前端服务异常')
      }
    } catch (error) {
      console.log('❌ 无法连接前端服务')
    }
    
    console.log('\n🚀 新企业级AI分析服务就绪!')
    
  } catch (error) {
    console.error('系统监控演示失败:', error.message)
  }
}

// 演示新的AI分析功能
async function demonstrateNewAIAnalysis() {
  try {
    console.log('\n🚀 启动企业级AI分析演示...')
    console.log('\n📋 功能特性展示:')
    console.log('  ✨ 多策略AI分析 (DeepSeek + 规则引擎)')
    console.log('  🔧 智能降级机制')
    console.log('  📊 实时分析进度')
    console.log('  🛡️ 高级风险识别')
    console.log('  📈 系统健康监控')
    console.log('  🔄 批量分析支持')
    console.log('  📝 详细验证报告')
    
    console.log('\n🌐 新API接口:')
    console.log('  • GET  /analysis-v2/system-status - 系统状态')
    console.log('  • POST /analysis-v2/analyze/:id - 启动分析')
    console.log('  • GET  /analysis-v2/status/:id - 查询进度')
    console.log('  • GET  /analysis-v2/result/:id - 获取结果')
    console.log('  • POST /analysis-v2/batch - 批量分析')
    
    console.log('\n📖 使用说明:')
    console.log('1. 前端访问: http://localhost:3000')
    console.log('2. 选择一个已完成的合同')
    console.log('3. 点击"开始AI分析"按钮')
    console.log('4. 体验实时分析进度')
    console.log('5. 查看企业级分析结果')
    
  } catch (error) {
    console.error('演示过程中发生错误:', error.message)
  }
}

// 主执行函数
async function main() {
  await demonstrateSystemMonitoring()
  await demonstrateNewAIAnalysis()
  
  console.log('\n🎯 演示完成！')
  console.log('==================================')
  console.log('✨ 企业级AI分析功能特性:')
  console.log('  • 多策略AI分析 (DeepSeek + 模拟)')
  console.log('  • 智能降级和故障恢复')
  console.log('  • 实时分析进度追踪')
  console.log('  • 高级风险识别和分类')
  console.log('  • 系统健康监控')
  console.log('  • 批量分析支持')
  console.log('  • 详细的验证报告')
  console.log('==================================')
}

// 运行演示
main().catch(console.error)