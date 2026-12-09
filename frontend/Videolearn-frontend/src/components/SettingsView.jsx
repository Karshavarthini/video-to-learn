import React, { useState } from 'react';
import { Cpu, Database, Save, CheckCircle2 } from 'lucide-react';

export default function SettingsView() {
  const [bedrockUrl, setBedrockUrl] = useState('https://bedrock-mantle.ap-south-1.api.aws/v1/chat/completions');
  const [bedrockModel, setBedrockModel] = useState('qwen.qwen3-coder-next');
  const [awsRegion, setAwsRegion] = useState('ap-south-1');
  const [dbUrl, setDbUrl] = useState('postgresql+asyncpg://postgres:root@localhost:5432/videoatlas');
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="dashboard-view">
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 500, color: 'var(--text-primary)' }}>Platform settings & infrastructure</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
          Configure AWS Bedrock LLM credentials, database endpoints, and AI models.
        </p>
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '760px' }}>
        {/* AWS Bedrock Config */}
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--primary)', fontWeight: 500 }}>
            <Cpu size={18} />
            <span style={{ fontSize: '16px', color: 'var(--text-primary)' }}>AWS Bedrock Mantle LLM configuration</span>
          </div>

          <div>
            <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              Bedrock API endpoint URL
            </label>
            <input
              type="text"
              className="url-input"
              style={{ width: '100%' }}
              value={bedrockUrl}
              onChange={(e) => setBedrockUrl(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                Bedrock model ID
              </label>
              <input
                type="text"
                className="url-input"
                style={{ width: '100%' }}
                value={bedrockModel}
                onChange={(e) => setBedrockModel(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                AWS default region
              </label>
              <input
                type="text"
                className="url-input"
                style={{ width: '100%' }}
                value={awsRegion}
                onChange={(e) => setAwsRegion(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Database Config */}
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--secondary)', fontWeight: 500 }}>
            <Database size={18} />
            <span style={{ fontSize: '16px', color: 'var(--text-primary)' }}>PostgreSQL & vector database config</span>
          </div>

          <div>
            <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              PostgreSQL async connection string
            </label>
            <input
              type="text"
              className="url-input"
              style={{ width: '100%' }}
              value={dbUrl}
              onChange={(e) => setDbUrl(e.target.value)}
            />
          </div>
        </div>

        {/* Save Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button type="submit" className="btn-primary" style={{ padding: '10px 20px' }}>
            <Save size={16} /> Save settings
          </button>
          {saved && (
            <span style={{ color: 'var(--success)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 500 }}>
              <CheckCircle2 size={16} /> Settings saved successfully!
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

