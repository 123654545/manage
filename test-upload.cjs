const FormData = require('form-data');
const fs = require('fs');
const axios = require('axios');

const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIyMzA0M2QyYS0wODUzLTQ5NjAtYjhhOC1kOTExM2I3NDA3ODIiLCJlbWFpbCI6InRlc3QyQGV4YW1wbGUuY29tIiwiaWF0IjoxNzY0MjIyMjQ3LCJleHAiOjE3NjQ4MjcwNDd9.MNQq6j6vONNxOi-JKdWkLgnOtJmsLI55TNn_Il7H9XU';

async function testUpload() {
  try {
    // 创建一个测试PDF文件
    const testContent = 'Test PDF content for upload testing';
    fs.writeFileSync('test-upload.pdf', testContent);
    
    // 创建表单数据
    const form = new FormData();
    form.append('file', fs.createReadStream('test-upload.pdf'), 'test-upload.pdf');
    
    const response = await axios.post('http://localhost:5001/contracts/upload', form, {
      headers: {
        ...form.getHeaders(),
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('Upload successful:', response.data);
  } catch (error) {
    console.error('Upload failed:', error.response?.data || error.message);
  }
}

testUpload();