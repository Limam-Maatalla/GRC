import dotenv from 'dotenv';
import connectDB from './config/db';
import StaffMember from './models/StaffMember';
import Asset from './models/Asset';
import Risk from './models/Risk';

dotenv.config();

const seedDatabase = async (): Promise<void> => {
  await connectDB();

  console.log('Clearing existing collections...');
  await Promise.all([StaffMember.deleteMany({}), Asset.deleteMany({}), Risk.deleteMany({})]);

  console.log('Creating RBAC demo users...');
  const [admin] = await StaffMember.create([
    {
      name: 'Tariq Al-Mansoor (Admin)',
      email: 'admin@grc.local',
      password: 'Admin@1234',
      role: 'admin',
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    },
    {
      name: 'Nadia Haddad (Risk Analyst)',
      email: 'analyst@grc.local',
      password: 'Analyst@1234',
      role: 'analyst',
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    },
    {
      name: 'Omar Farooq (Auditor/Viewer)',
      email: 'viewer@grc.local',
      password: 'Viewer@1234',
      role: 'viewer',
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    },
  ]);

  console.log('Seeding information assets across classification tiers...');
  const assets = await Asset.insertMany([
    {
      name: 'Core Banking & Payment Ledger DB',
      assetType: 'Database',
      owner: 'Khalid Al-Harbi',
      department: 'Financial Systems',
      classification: 'Restricted',
      sensitivityScore: 5,
      assetValue: 850000,
      description: 'Primary transactional ledger containing payment credentials and account balances.',
      createdBy: admin._id,
    },
    {
      name: 'Customer PII & KYC Vault',
      assetType: 'Cloud Storage',
      owner: 'Salma Benali',
      department: 'Customer Operations',
      classification: 'Restricted',
      sensitivityScore: 5,
      assetValue: 600000,
      description: 'Encrypted bucket storing national IDs, passports, and customer records.',
      createdBy: admin._id,
    },
    {
      name: 'HR Payroll & Employee Records',
      assetType: 'Application',
      owner: 'Mona Al-Qahtani',
      department: 'Human Resources',
      classification: 'Confidential',
      sensitivityScore: 4,
      assetValue: 220000,
      description: 'Employee compensation, contracts, and performance evaluations.',
      createdBy: admin._id,
    },
    {
      name: 'Internal Engineering Wiki & Jira',
      assetType: 'Server',
      owner: 'Youssef Darwish',
      department: 'Engineering',
      classification: 'Internal',
      sensitivityScore: 3,
      assetValue: 120000,
      description: 'Internal architecture diagrams, runbooks, and sprint boards.',
      createdBy: admin._id,
    },
    {
      name: 'Corporate Marketing Website',
      assetType: 'Application',
      owner: 'Rami Saleh',
      department: 'Marketing',
      classification: 'Public',
      sensitivityScore: 1,
      assetValue: 35000,
      description: 'Public-facing brand website and press releases.',
      createdBy: admin._id,
    },
    {
      name: 'Legacy File Share Server (SRV-09)',
      assetType: 'Server',
      owner: 'Unassigned / IT Ops',
      department: 'IT Infrastructure',
      classification: 'Unclassified',
      sensitivityScore: 3,
      assetValue: 95000,
      description: 'Older shared drive pending data discovery and owner sign-off.',
      createdBy: admin._id,
    },
    {
      name: 'Acquired Branch Backup Archive',
      assetType: 'Endpoint',
      owner: 'Pending Review',
      department: 'Operations',
      classification: 'Unclassified',
      sensitivityScore: 4,
      assetValue: 140000,
      description: 'External backup drives awaiting classification review.',
      createdBy: admin._id,
    },
  ]);

  console.log('Seeding risks with automatic SLE & ALE calculation...');
  await Risk.create([
    {
      title: 'SQL Injection / Exfiltration on Core Payment Ledger',
      asset: assets[0]._id,
      threatCategory: 'Data Breach',
      assetValue: 850000,
      exposureFactor: 0.6,
      aro: 0.4,
      mitigationPlan: 'Enforce parameterized queries, WAF virtual patching, and DB activity monitoring.',
      createdBy: admin._id,
    },
    {
      title: 'Ransomware Encryption of Customer KYC Vault',
      asset: assets[1]._id,
      threatCategory: 'Ransomware',
      assetValue: 600000,
      exposureFactor: 0.5,
      aro: 0.3,
      mitigationPlan: 'Immutable offline backups, MFA on all privileged IAM roles, and EDR isolation.',
      createdBy: admin._id,
    },
    {
      title: 'Unauthorized Access to Unclassified Legacy Shares',
      asset: assets[5]._id,
      threatCategory: 'Unauthorized Access',
      assetValue: 95000,
      exposureFactor: 0.5,
      aro: 1.0,
      mitigationPlan: 'Restrict SMB permissions, enable DLP scan, and assign formal data owner.',
      createdBy: admin._id,
    },
    {
      title: 'Exposure of HR Salary Export via Over-Permissive Share',
      asset: assets[2]._id,
      threatCategory: 'Insider Threat',
      assetValue: 220000,
      exposureFactor: 0.25,
      aro: 0.2,
      mitigationPlan: 'Apply least-privilege RBAC and watermarking on sensitive HR reports.',
      createdBy: admin._id,
    },
    {
      title: 'Defacement / Temporary Outage of Marketing Portal',
      asset: assets[4]._id,
      threatCategory: 'Service Outage',
      assetValue: 35000,
      exposureFactor: 0.2,
      aro: 0.5,
      mitigationPlan: 'Use CDN caching, automated failover, and CI/CD branch protections.',
      createdBy: admin._id,
    },
  ]);

  console.log('Seed completed successfully!');
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
