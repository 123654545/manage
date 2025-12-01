import axios from 'axios'
import dotenv from 'dotenv'

dotenv.config()

async function diagnoseDeepSeek() {
  console.log('🔍 DeepSeek API 详细诊断...\n')

  const apiKey = process.env.DEEPSEEK_API_KEY
  const baseURL = process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/v1'

  console.log('1. 配置信息:')
  console.log('   API Key:', apiKey ? `${apiKey.substring(0, 10)}...` : '未配置')
  console.log('   Base URL:', baseURL)

  if (!apiKey) {
    console.log('❌ API Key 未配置')
    return
  }

  // 2. 测试基础连接
  console.log('\n2. 测试基础连接...')
  try {
    const testResponse = await axios.get(baseURL, {
      timeout: 10000,
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })
    console.log('✅ 基础连接成功')
  } catch (error) {
    console.log('❌ 基础连接失败:', error.message)
    console.log('   可能原因: 网络问题、API地址错误、认证失败')
  }

  // 3. 测试模型调用
  console.log('\n3. 测试模型调用...')
  try {
    const response = await axios.post(`${baseURL}/chat/completions`, {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'user',
          content: '请回复"测试成功"'
        }
      ],
      max_tokens: 10,
      temperature: 0.1
    }, {
      timeout: 15000,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    })

    if (response.data && response.data.choices && response.data.choices[0]) {
      console.log('✅ 模型调用成功')
      console.log('   模型响应:', response.data.choices[0].message.content)
    } else {
      console.log('❌ 模型响应格式异常')
    }

  } catch (error) {
    console.log('❌ 模型调用失败:')
    
    if (error.response) {
      console.log('   HTTP状态:', error.response.status)
      console.log('   错误类型:', error.response.data?.error?.type || '未知')
      console.log('   错误信息:', error.response.data?.error?.message || error.response.data?.message || error.message)
      
      // 提供针对性建议
      switch (error.response.status) {
        case 401:
          console.log('   💡 建议: 检查API Key是否正确且有效')
          break
        case 403:
          console.log('   💡 建议: 检查API Key权限和余额')
          break
        case 429:
          console.log('   💡 建议: 请求频率过高，请稍后重试')
          break
        case 500:
          console.log('   💡 建议: DeepSeek服务器问题，稍后重试')
          break
      }
    } else if (error.code === 'ECONNABORTED') {
      console.log('   请求超时:', error.message)
      console.log('   💡 建议: 检查网络连接或增加超时时间')
    } else if (error.code === 'ENOTFOUND') {
      console.log('   域名解析失败:', error.message)
      console.log('   💡 建议: 检查网络连接和DNS设置')
    } else {
      console.log('   网络错误:', error.message)
    }
  }

  // 4. 测试完整的合同分析调用
  console.log('\n4. 测试完整合同分析...')
  const contractText = `
甲方：测试公司
乙方：测试个人
合同金额：人民币5万元
期限：2024年1月1日至2024年12月31日
  `.trim()

  try {
    const analysisResponse = await axios.post(`${baseURL}/chat/completions`, {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是合同法律专家，请分析合同文本。'
        },
        {
          role: 'user',
          content: `请分析以下合同：\n${contractText}\n\n以JSON格式返回关键条款和风险点。`
        }
      ],
      max_tokens: 1000,
      temperature: 0.1,
      response_format: {
        type: "json_object"
      }
    }, {
      timeout: 20000,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    })

    if (analysisResponse.data && analysisResponse.data.choices) {
      const result = analysisResponse.data.choices[0].message.content
      console.log('✅ 合同分析调用成功')
      console.log('   响应长度:', result.length, '字符')
      console.log('   响应预览:', result.substring(0, 200) + '...')
    }

  } catch (error) {
    console.log('❌ 合同分析调用失败:', error.message)
  }

  console.log('\n📋 诊断总结:')
  console.log('- 如果基础连接成功但模型调用失败，可能是权限或配置问题')
  console.log('- 如果所有测试都失败，可能是网络或API Key问题')
  console.log('- 如果部分成功，可能是参数或模型选择问题')
}

diagnoseDeepSeek().catch(console.error)