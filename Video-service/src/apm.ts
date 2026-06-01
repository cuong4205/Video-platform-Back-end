import * as apm from 'elastic-apm-node';

apm.start({
  serviceName: 'video-sharing-api',
  apiKey: '<ELASTIC_SECRET_TOKEN>',
  serverUrl:
    'https://my-observability-project-acf6ed.apm.us-central1.gcp.elastic.cloud:443',
  environment: 'development',
});

export default apm;
