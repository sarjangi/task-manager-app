import jwt from 'jsonwebtoken';
import { User, Workspace, Project } from './models/index.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

async function setupTestData() {
  console.log('🔄 Connecting to database...');
  await connectDatabase();

  try {
    console.log('\n📝 Creating test user...');
    // Create test user
    let user = await User.findOne({ email: 'test@example.com' });
    if (!user) {
      user = await User.create({
        email: 'test@example.com',
        password_hash: 'test123', // Will be hashed by pre-save hook
        name: 'Test User',
      });
      console.log('✅ Test user created:', user._id);
    } else {
      console.log('✅ Test user already exists:', user._id);
    }

    console.log('\n📝 Creating test workspace...');
    // Create test workspace
    let workspace = await Workspace.findOne({ owner_id: user._id });
    if (!workspace) {
      workspace = await Workspace.create({
        name: 'Test Workspace',
        description: 'Workspace for testing',
        owner_id: user._id,
        member_ids: [user._id],
      });
      console.log('✅ Test workspace created:', workspace._id);
    } else {
      console.log('✅ Test workspace already exists:', workspace._id);
    }

    console.log('\n📝 Creating test project...');
    // Create test project
    let project = await Project.findOne({ workspace_id: workspace._id });
    if (!project) {
      project = await Project.create({
        workspace_id: workspace._id,
        name: 'Test Project',
        description: 'Project for testing tasks',
        color: '#3B82F6',
        created_by: user._id,
      });
      console.log('✅ Test project created:', project._id);
    } else {
      console.log('✅ Test project already exists:', project._id);
    }

    console.log('\n🔑 Generating JWT token...');
    // Generate JWT token
    const token = jwt.sign({ userId: user._id.toString() }, env.JWT_SECRET, {
      expiresIn: '24h',
    });

    // Development/test output only. Remove or comment out for production.
    console.log('\nSetup complete!\n');
    console.log('---------------------------------------------');
    console.log('Test Data:');
    console.log('---------------------------------------------');
    console.log(`User ID:      ${user._id}`);
    console.log(`Workspace ID: ${workspace._id}`);
    console.log(`Project ID:   ${project._id}`);
    console.log('\nJWT Token (copy this):\n');
    console.log(token);
    console.log('---------------------------------------------');
    console.log('\nExample API Calls:\n');
    console.log('# Create a task:');
    console.log(`curl -X POST http://localhost:3001/api/v1/tasks \\`);
    console.log(`  -H "Content-Type: application/json" \\`);
    console.log(`  -H "Authorization: Bearer ${token}" \\`);
    console.log(`  -d '{"project_id": "${project._id}", "title": "My first task", "description": "Test task description", "status": "todo", "priority": "medium"}'\n`);
    console.log('# Get all tasks:');
    console.log(`curl -X GET "http://localhost:3001/api/v1/tasks?project_id=${project._id}" \\`);
    console.log(`  -H "Authorization: Bearer ${token}"\n`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await disconnectDatabase();
    console.log('👋 Database disconnected');
    process.exit(0);
  }
}

setupTestData();
