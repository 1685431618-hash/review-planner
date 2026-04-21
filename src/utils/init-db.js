const { initDatabase, insertSampleResources } = require('./database');

async function main() {
  console.log('🚀 开始初始化数据库...');
  
  try {
    await initDatabase();
    insertSampleResources();
    
    console.log('\n✅ 数据库初始化完成！');
    console.log('\n📋 下一步：');
    console.log('1. 复制 .env.example 为 .env 并配置阿里云 API Key');
    console.log('2. 运行 npm start 启动服务器');
    console.log('3. 访问 http://localhost:3000\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ 初始化失败:', error);
    process.exit(1);
  }
}

main();
