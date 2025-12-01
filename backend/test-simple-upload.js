import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

// 测试上传功能
async function testUpload() {
  try {
    console.log('🔍 测试合同上传接口...');
    
    // 创建一个简单的测试文件
    const testContent = '这是一个测试合同文件内容';
    fs.writeFileSync('./test-file.txt', testContent);
    
    const formData = new FormData();
    formData.append('file', fs.createReadStream('./test-file.txt'));
    
    const response = await axios.post('http://localhost:5001/contracts/upload', formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': 'Bearer test-token'  // 需要有效的JWT token
      }
    });
    
    console.log('✅ 上传成功:', response.data);
    
  } catch (error) {
    console.error('❌ 上传失败:');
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

testUpload();