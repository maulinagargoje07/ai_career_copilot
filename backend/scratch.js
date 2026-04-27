const { scrapeJobs } = require('./src/services/jobScraperService');
scrapeJobs('software engineer').then(jobs => console.log(jobs.map(j => j.url)));
