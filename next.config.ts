import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
import { execSync } from 'child_process';
import { availableParallelism } from 'os';

const getGitInfo = () => {
  try {
    const commitDate = execSync('git log -1 --format="%ci"', {
      encoding: 'utf8',
    }).trim();

    return {
      lastCommitDate: new Date(commitDate).toISOString(),
    };
  } catch (error) {
    console.warn('Failed to get git info:', error);
    return {
      lastCommitDate: new Date().toISOString(),
    };
  }
};

const gitInfo = getGitInfo();

const nextConfig: NextConfig = {
  env: {
    GIT_LAST_COMMIT_DATE: gitInfo.lastCommitDate,
    ELIN_EA_VERSION: 'EA 23.362 Patch 1',
    ELIN_NIGHTLY_VERSION: 'EA 23.365',
  },
  turbopack: {
    // A worktree under .claude/worktrees/ sits inside the main checkout, whose
    // package-lock.json Next.js would otherwise pick as the workspace root.
    root: import.meta.dirname,
    rules: {
      '*.csv': {
        loaders: ['raw-loader'],
        as: '*.js',
      },
    },
  },
  // `npm run build` in the GitHub Actions CI runs the same type check, and
  // master requires that CI to pass.
  typescript: {
    ignoreBuildErrors: process.env.WORKERS_CI === '1',
  },
  experimental: {
    // Next.js defaults to one worker fewer than the CPU count, which is a
    // single worker on the 2 vCPU of the Workers Builds Free plan.
    cpus: availableParallelism(),
    turbopackFileSystemCacheForBuild: true,
    staleTimes: {
      dynamic: 180, // 動的ページを3分間キャッシュ
      static: 180, // 静的ページを3分間キャッシュ
    },
  },
};

// public/_redirects does this on Cloudflare. rewrites() and redirects() in the
// export build would only produce a warning, so they are added for `next dev`
// alone.
const archiveRedirects: NextConfig['redirects'] = async () => [
  {
    source: '/:lang/EA-:ver',
    destination: '/:lang/EA-:ver/charas',
    permanent: true,
  },
];

const archiveRewrites: NextConfig['rewrites'] = async () => [
  {
    source: '/:lang/EA-:ver/charas',
    destination: '/:lang/archive/charas',
  },
  {
    source: '/:lang/EA-:ver/charas/:id',
    destination: '/:lang/archive/charas/detail',
  },
  {
    source: '/:lang/EA-:ver/feats',
    destination: '/:lang/archive/feats',
  },
  {
    source: '/:lang/EA-:ver/feats/:alias',
    destination: '/:lang/archive/feats/detail',
  },
  {
    source: '/:lang/EA-:ver/abilities',
    destination: '/:lang/archive/abilities',
  },
  {
    source: '/:lang/EA-:ver/abilities/:alias',
    destination: '/:lang/archive/abilities/detail',
  },
  {
    source: '/:lang/EA-:ver/things',
    destination: '/:lang/archive/things',
  },
  {
    source: '/:lang/EA-:ver/things/categories/:id',
    destination: '/:lang/archive/things/categories/detail',
  },
  {
    source: '/:lang/EA-:ver/things/:id',
    destination: '/:lang/archive/things/detail',
  },
  {
    source: '/:lang/EA/things/:id',
    destination: '/:lang/EA/things/detail',
  },
  {
    source: '/:lang/Nightly/things/:id',
    destination: '/:lang/Nightly/things/detail',
  },
  {
    source: '/:lang/EA-:ver/sources',
    destination: '/:lang/archive/sources',
  },
];

// `next dev` also leaves out `output: 'export'`: with it, the dev server
// rejects an archive URL for not being among the shell's static params.
const resolveConfig = (phase: string): NextConfig =>
  phase === PHASE_DEVELOPMENT_SERVER
    ? {
        ...nextConfig,
        rewrites: archiveRewrites,
        redirects: archiveRedirects,
      }
    : { ...nextConfig, output: 'export' };

export default resolveConfig;
