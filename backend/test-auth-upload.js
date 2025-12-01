import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

// 先登录获取有效token
async function loginAndUpload() {
  try {
    console.log('🔐 先登录获取有效token...');
    
    // 使用测试用户登录
    const loginResponse = await axios.post('http://localhost:5001/auth/login', {
      email: 'test2@example.com',
      password: 'password123'
    });
    
    if (!loginResponse.data.success) {
      console.error('❌ 登录失败:', loginResponse.data.message);
      return;
    }
    
    const token = loginResponse.data.data.token;
    console.log('✅ 登录成功，获取到token');
    
    // 测试上传功能
    console.log('📤 测试合同上传...');
    
    // 创建一个简单的测试文件
    const testContent = '这是一个测试合同文件内容';
    fs.writeFileSync('./test-file.txt', testContent);
    
    const formData = new FormData();
    formData.append('file', fs.createReadStream('./test-file.txt'));
    
    const uploadResponse = await axios.post('http://localhost:5001/contracts/upload', formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ 上传成功:', uploadResponse.data);
    
  } catch (error) {
    console.error('❌ 操作失败:');
    if (error.response) {
      console.error('状态码:', error.response.status);
      console.error('错误信息:', error.response.data);
    } else {
      console.error('错误:', error.message);
    }
  } finally {
    // 清理测试文件
    if (fs.existsSync('./test-file.txt')) {
      fs.unlinkSync('./test-file.txt');
    }
  }
}

loginAndUpload();