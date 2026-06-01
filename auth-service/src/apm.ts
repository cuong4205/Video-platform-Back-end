import * as apm from 'elastic-apm-node';

apm.start({
  serviceName: 'auth-service',
  apiKey: '<ELASTIC_APM_SECRET_KEY>',
  serverUrl:
    'https://my-observability-project-acf6ed.apm.us-central1.gcp.elastic.cloud:443',
  environment: 'development',
});

export default apm;
