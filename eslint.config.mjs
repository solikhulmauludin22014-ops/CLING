import nextVitals from 'eslint-config-next/core-web-vitals'

const eslintConfig = [
  {
    ignores: [
      '.next/**',
      '.agent/**',
      '.venv/**',
      'node_modules/**',
      'python_service/**',
      'temp_python/**',
      'tools/**',
      'supabase/**',
    ],
  },
  ...nextVitals,
  {
    rules: {
      '@next/next/no-img-element': 'off',
    },
  },
]

export default eslintConfig
