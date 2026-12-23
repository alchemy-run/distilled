## v1.0.0-rc.24

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- Peer effect on 4.2.x and bump to 4.2.0 &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/2158 [<samp>(390c6)</samp>](https://github.com/alchemy-run/distilled/commit/390c6329e)
- Retire @distilled.cloud/google-workspace; its APIs ship in @distilled.cloud/gcp &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2284 [<samp>(f9799)</samp>](https://github.com/alchemy-run/distilled/commit/f97993604)
- Every throw in shipped code is named, caught or explained &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1683 [<samp>(4322f)</samp>](https://github.com/alchemy-run/distilled/commit/4322f4086)
- **adyen**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2699 [<samp>(609de)</samp>](https://github.com/alchemy-run/distilled/commit/609de0085)
- **anthropic**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2700 [<samp>(b4b4e)</samp>](https://github.com/alchemy-run/distilled/commit/b4b4e8cca)
- **apache-superset**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2411 [<samp>(1c16e)</samp>](https://github.com/alchemy-run/distilled/commit/1c16e6230)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2444 [<samp>(f4c34)</samp>](https://github.com/alchemy-run/distilled/commit/f4c34cded)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2515 [<samp>(fc948)</samp>](https://github.com/alchemy-run/distilled/commit/fc948a0d9)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2677 [<samp>(728b4)</samp>](https://github.com/alchemy-run/distilled/commit/728b40a2b)
- **auth0**:
  - Client credentials, pagination, typed errors and file uploads &nbsp;-&nbsp; by **Jeremie Dayan** and **Claude** in https://github.com/alchemy-run/distilled/issues/2671 [<samp>(0b008)</samp>](https://github.com/alchemy-run/distilled/commit/0b00836b4)
  - Read 202 response bodies &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2709 [<samp>(d646f)</samp>](https://github.com/alchemy-run/distilled/commit/d646f02c6)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2746 [<samp>(a1a3f)</samp>](https://github.com/alchemy-run/distilled/commit/a1a3f5f45)
- **aws**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2410 [<samp>(04d19)</samp>](https://github.com/alchemy-run/distilled/commit/04d1946b5)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2747 [<samp>(b1881)</samp>](https://github.com/alchemy-run/distilled/commit/b1881a817)
  - Secrets are Redacted in requests too &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2829 [<samp>(c1602)</samp>](https://github.com/alchemy-run/distilled/commit/c1602f0fd)
  - **ec2**:
    - Type secondary network and subnet errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2162 [<samp>(ae879)</samp>](https://github.com/alchemy-run/distilled/commit/ae8799f00)
    - Type InsufficientHostCapacity on AllocateHosts &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2163 [<samp>(70dd6)</samp>](https://github.com/alchemy-run/distilled/commit/70dd6f7cb)
  - **rds**:
    - Type a malformed BranchName on DescribeBranches as InvalidBranchName &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2297 [<samp>(75c0f)</samp>](https://github.com/alchemy-run/distilled/commit/75c0f040e)
- **azure**:
  - Azure api-version pins, typed in-progress and quota errors, raw ListFunctionKeys &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2160 [<samp>(5a3d0)</samp>](https://github.com/alchemy-run/distilled/commit/5a3d094e5)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2743 [<samp>(1d31f)</samp>](https://github.com/alchemy-run/distilled/commit/1d31fe368)
- **bitbucket**:
  - Type a comment's parent as { id } &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2790 [<samp>(bfd35)</samp>](https://github.com/alchemy-run/distilled/commit/bfd35d468)
- **bluesky**:
  - Give uploadVideo its did and name, the job status it answers, and AlreadyExists &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2023 [<samp>(a50ea)</samp>](https://github.com/alchemy-run/distilled/commit/a50eabadd)
  - Drop the always-0 code from typed XRPC errors &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2287 [<samp>(cae65)</samp>](https://github.com/alchemy-run/distilled/commit/cae65d1f9)
- **boat-dev**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2734 [<samp>(c0977)</samp>](https://github.com/alchemy-run/distilled/commit/c0977317f)
- **clerk**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2263 [<samp>(025f3)</samp>](https://github.com/alchemy-run/distilled/commit/025f3f15f)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2377 [<samp>(74bfe)</samp>](https://github.com/alchemy-run/distilled/commit/74bfe5cd3)
- **clickhouse-cloud**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2246 [<samp>(d1070)</samp>](https://github.com/alchemy-run/distilled/commit/d1070cd1b)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2770 [<samp>(0b3be)</samp>](https://github.com/alchemy-run/distilled/commit/0b3be078a)
- **cloudflare**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2276 [<samp>(5760b)</samp>](https://github.com/alchemy-run/distilled/commit/5760bebc0)
  - Type createCustomHostname's duplicate and refused-name answers &nbsp;-&nbsp; by **Zach Bimson** in https://github.com/alchemy-run/distilled/issues/2470 [<samp>(19642)</samp>](https://github.com/alchemy-run/distilled/commit/19642c885)
  - Page R2's listBuckets by its cursor, and type a KV namespace title over the limit &nbsp;-&nbsp; by **Zach Bimson** in https://github.com/alchemy-run/distilled/issues/2469 [<samp>(b1c4a)</samp>](https://github.com/alchemy-run/distilled/commit/b1c4a33c1)
  - Type the Durable Object exports refusals on Worker uploads and deployments &nbsp;-&nbsp; by **Zach Bimson** in https://github.com/alchemy-run/distilled/issues/2471 [<samp>(bba24)</samp>](https://github.com/alchemy-run/distilled/commit/bba24853a)
  - Type the workers_for_platforms script operations a platform uses &nbsp;-&nbsp; by **Zach Bimson** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2472 [<samp>(a7a83)</samp>](https://github.com/alchemy-run/distilled/commit/a7a83a426)
  - Type putDomain's externally managed DNS records conflict &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2601 [<samp>(c6c4a)</samp>](https://github.com/alchemy-run/distilled/commit/c6c4a37dd)
  - Type a missing Stream video as StreamVideoNotFound &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2605 [<samp>(66f1a)</samp>](https://github.com/alchemy-run/distilled/commit/66f1ad06b)
  - Model listModels' result as the envelope payload &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2607 [<samp>(c7a4b)</samp>](https://github.com/alchemy-run/distilled/commit/c7a4b2a33)
  - Model the Email Sending send request body &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2608 [<samp>(0ef4b)</samp>](https://github.com/alchemy-run/distilled/commit/0ef4ba30b)
  - Type Email Sending send addresses and attachments &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2621 [<samp>(05609)</samp>](https://github.com/alchemy-run/distilled/commit/05609cadb)
  - Generate from cloudflare's openapi.json &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2797 [<samp>(a1396)</samp>](https://github.com/alchemy-run/distilled/commit/a13963647)
  - Restore shapes the OpenAPI move lost &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2802 [<samp>(c264a)</samp>](https://github.com/alchemy-run/distilled/commit/c264a0d5d)
  - Generate from cloudflare's openapi.json with cloudflare's names &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2807 [<samp>(c84d6)</samp>](https://github.com/alchemy-run/distilled/commit/c84d67408)
- **codegen**:
  - Type secrets in responses as Redacted &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2808 [<samp>(880eb)</samp>](https://github.com/alchemy-run/distilled/commit/880eb6633)
  - Secrets are Redacted in requests too &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2819 [<samp>(865c8)</samp>](https://github.com/alchemy-run/distilled/commit/865c89b81)
- **coinflow**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2167 [<samp>(a4849)</samp>](https://github.com/alchemy-run/distilled/commit/a4849fae0)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2251 [<samp>(7dcdb)</samp>](https://github.com/alchemy-run/distilled/commit/7dcdb72e7)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2399 [<samp>(18f71)</samp>](https://github.com/alchemy-run/distilled/commit/18f71737c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2740 [<samp>(f1a9a)</samp>](https://github.com/alchemy-run/distilled/commit/f1a9a3520)
- **convex**:
  - UpdateEnvironmentVariables has a typed RequiredEnvironmentVariable error &nbsp;-&nbsp; by **Daniel Sticker** in https://github.com/alchemy-run/distilled/issues/2278 [<samp>(3cce2)</samp>](https://github.com/alchemy-run/distilled/commit/3cce2f248)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2382 [<samp>(50e7d)</samp>](https://github.com/alchemy-run/distilled/commit/50e7d0f87)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2757 [<samp>(3ce42)</samp>](https://github.com/alchemy-run/distilled/commit/3ce422809)
- **coolify**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2459 [<samp>(93688)</samp>](https://github.com/alchemy-run/distilled/commit/93688d2aa)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2856 [<samp>(3a4ee)</samp>](https://github.com/alchemy-run/distilled/commit/3a4eeb580)
- **core**:
  - One base64 codec for every SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1686 [<samp>(2ede4)</samp>](https://github.com/alchemy-run/distilled/commit/2ede42746)
  - Webhook verifiers require a TimingSafeEqual layer &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2711 [<samp>(480dd)</samp>](https://github.com/alchemy-run/distilled/commit/480ddd551)
  - Secrets are Redacted in hand-written credentials and webhooks &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2827 [<samp>(9092d)</samp>](https://github.com/alchemy-run/distilled/commit/9092d6416)
- **customerio**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2373 [<samp>(3f940)</samp>](https://github.com/alchemy-run/distilled/commit/3f9408d9f)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2750 [<samp>(3a863)</samp>](https://github.com/alchemy-run/distilled/commit/3a863144f)
- **datadog**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2268 [<samp>(d4e5e)</samp>](https://github.com/alchemy-run/distilled/commit/d4e5ee670)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2375 [<samp>(4d80e)</samp>](https://github.com/alchemy-run/distilled/commit/4d80ed541)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2720 [<samp>(ab3da)</samp>](https://github.com/alchemy-run/distilled/commit/ab3da2fb6)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2851 [<samp>(080ab)</samp>](https://github.com/alchemy-run/distilled/commit/080ab6571)
- **daytona**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2415 [<samp>(75acf)</samp>](https://github.com/alchemy-run/distilled/commit/75acf6378)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2736 [<samp>(86619)</samp>](https://github.com/alchemy-run/distilled/commit/866196f43)
- **dev**:
  - Declare typed members on generated error classes &nbsp;-&nbsp; by **Jason Kuhrt** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2661 [<samp>(4220d)</samp>](https://github.com/alchemy-run/distilled/commit/4220d2f10)
- **digitalocean**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2517 [<samp>(7b2c4)</samp>](https://github.com/alchemy-run/distilled/commit/7b2c4886d)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2707 [<samp>(e8e71)</samp>](https://github.com/alchemy-run/distilled/commit/e8e71ab06)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2835 [<samp>(03076)</samp>](https://github.com/alchemy-run/distilled/commit/0307651de)
- **discord**:
  - Send webhook messages as multipart so they can carry files &nbsp;-&nbsp; by **Michael K** and **maximebrmd** in https://github.com/alchemy-run/distilled/issues/2277 [<samp>(7501e)</samp>](https://github.com/alchemy-run/distilled/commit/7501e5155)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2769 [<samp>(2d176)</samp>](https://github.com/alchemy-run/distilled/commit/2d17644d8)
- **doppler**:
  - Align credential setup and authentication errors &nbsp;-&nbsp; by **Yuzu** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1802 [<samp>(c0d02)</samp>](https://github.com/alchemy-run/distilled/commit/c0d02e954)
- **elasticsearch**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2408 [<samp>(6b623)</samp>](https://github.com/alchemy-run/distilled/commit/6b62375d6)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2710 [<samp>(314de)</samp>](https://github.com/alchemy-run/distilled/commit/314de93f9)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2850 [<samp>(10734)</samp>](https://github.com/alchemy-run/distilled/commit/107347151)
- **entire**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2274 [<samp>(9672c)</samp>](https://github.com/alchemy-run/distilled/commit/9672c8af4)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2400 [<samp>(d2917)</samp>](https://github.com/alchemy-run/distilled/commit/d2917322c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2735 [<samp>(0d1c4)</samp>](https://github.com/alchemy-run/distilled/commit/0d1c4cebd)
- **fly-io**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2270 [<samp>(d9446)</samp>](https://github.com/alchemy-run/distilled/commit/d9446f3b0)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2676 [<samp>(236ad)</samp>](https://github.com/alchemy-run/distilled/commit/236ada59b)
- **gcp**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2168 [<samp>(4017a)</samp>](https://github.com/alchemy-run/distilled/commit/4017abe97)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2256 [<samp>(475d1)</samp>](https://github.com/alchemy-run/distilled/commit/475d173b2)
  - Type UserCreationNotComplete on Directory user mutations &nbsp;-&nbsp; by **Patt O'Brien** in https://github.com/alchemy-run/distilled/issues/2224 [<samp>(1bca5)</samp>](https://github.com/alchemy-run/distilled/commit/1bca503fe)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2413 [<samp>(89aea)</samp>](https://github.com/alchemy-run/distilled/commit/89aea678d)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2467 [<samp>(6b395)</samp>](https://github.com/alchemy-run/distilled/commit/6b395242e)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2522 [<samp>(9bb75)</samp>](https://github.com/alchemy-run/distilled/commit/9bb7568df)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2738 [<samp>(3737d)</samp>](https://github.com/alchemy-run/distilled/commit/3737d34a8)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2787 [<samp>(5db07)</samp>](https://github.com/alchemy-run/distilled/commit/5db075f3a)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2868 [<samp>(63768)</samp>](https://github.com/alchemy-run/distilled/commit/6376881f6)
- **github**:
  - Type AppKeyNotReady on the App-JWT installation operations &nbsp;-&nbsp; by **Patt O'Brien** in https://github.com/alchemy-run/distilled/issues/2223 [<samp>(73f40)</samp>](https://github.com/alchemy-run/distilled/commit/73f4095af)
- **growthbook**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2414 [<samp>(b3f6e)</samp>](https://github.com/alchemy-run/distilled/commit/b3f6e8bdc)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2705 [<samp>(ea765)</samp>](https://github.com/alchemy-run/distilled/commit/ea76531e7)
- **hostinger**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2378 [<samp>(28fb6)</samp>](https://github.com/alchemy-run/distilled/commit/28fb66024)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2518 [<samp>(94f1f)</samp>](https://github.com/alchemy-run/distilled/commit/94f1fe615)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2725 [<samp>(8b5cb)</samp>](https://github.com/alchemy-run/distilled/commit/8b5cb44c0)
- **huggingface**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2165 [<samp>(08af7)</samp>](https://github.com/alchemy-run/distilled/commit/08af7a4ae)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2865 [<samp>(f0bf8)</samp>](https://github.com/alchemy-run/distilled/commit/f0bf84011)
- **infisical**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2228 [<samp>(a2cdb)</samp>](https://github.com/alchemy-run/distilled/commit/a2cdb46de)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2406 [<samp>(b7552)</samp>](https://github.com/alchemy-run/distilled/commit/b75521a50)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2691 [<samp>(b5ab6)</samp>](https://github.com/alchemy-run/distilled/commit/b5ab6fb68)
- **intercom**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2260 [<samp>(df400)</samp>](https://github.com/alchemy-run/distilled/commit/df400fc4c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2748 [<samp>(adedf)</samp>](https://github.com/alchemy-run/distilled/commit/adedfa30f)
- **jira**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2271 [<samp>(63fc6)</samp>](https://github.com/alchemy-run/distilled/commit/63fc6fc2e)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2393 [<samp>(6e177)</samp>](https://github.com/alchemy-run/distilled/commit/6e177962a)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2729 [<samp>(3b2c1)</samp>](https://github.com/alchemy-run/distilled/commit/3b2c1aedc)
- **launchdarkly**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2266 [<samp>(b5a41)</samp>](https://github.com/alchemy-run/distilled/commit/b5a41d108)
- **meilisearch**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2722 [<samp>(37952)</samp>](https://github.com/alchemy-run/distilled/commit/37952a50c)
- **mercury**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2708 [<samp>(5cd60)</samp>](https://github.com/alchemy-run/distilled/commit/5cd609e82)
- **meta-business**:
  - Send ids as strings, post to media_publish, type insights metric and period &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2014 [<samp>(b991a)</samp>](https://github.com/alchemy-run/distilled/commit/b991a7431)
  - Type what createPageVideoReels answers &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2036 [<samp>(6b1dc)</samp>](https://github.com/alchemy-run/distilled/commit/6b1dcd5aa)
  - Type the Send API's message, tag and response on createPageMessages &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2032 [<samp>(52504)</samp>](https://github.com/alchemy-run/distilled/commit/5250435f9)
  - Call Instagram Login's token exchange and refresh at /access_token and /refresh_access_token &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2030 [<samp>(26ef9)</samp>](https://github.com/alchemy-run/distilled/commit/26ef9861c)
- **metabase**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2330 [<samp>(c4fd2)</samp>](https://github.com/alchemy-run/distilled/commit/c4fd2ec05)
- **modal**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2253 [<samp>(1e3fe)</samp>](https://github.com/alchemy-run/distilled/commit/1e3fe838d)
  - Type the SX sandbox errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2340 [<samp>(57ed5)</samp>](https://github.com/alchemy-run/distilled/commit/57ed527b8)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2407 [<samp>(80031)</samp>](https://github.com/alchemy-run/distilled/commit/8003185bb)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2704 [<samp>(e8d01)</samp>](https://github.com/alchemy-run/distilled/commit/e8d01281f)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2837 [<samp>(2efae)</samp>](https://github.com/alchemy-run/distilled/commit/2efae8e1f)
- **mongodb-atlas**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2766 [<samp>(0b296)</samp>](https://github.com/alchemy-run/distilled/commit/0b2961ecd)
- **multica**:
  - Add the routes Multica's client never calls and fix the project subscription response &nbsp;-&nbsp; by **David Rowe** in https://github.com/alchemy-run/distilled/issues/2531 [<samp>(4ecc0)</samp>](https://github.com/alchemy-run/distilled/commit/4ecc0ee1f)
  - Type webhook trigger providers and signing secrets, redact webhook URLs &nbsp;-&nbsp; by **David Rowe** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2530 [<samp>(148a2)</samp>](https://github.com/alchemy-run/distilled/commit/148a29fdc)
- **neon**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2272 [<samp>(7c595)</samp>](https://github.com/alchemy-run/distilled/commit/7c59582ad)
- **notion**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2762 [<samp>(c1558)</samp>](https://github.com/alchemy-run/distilled/commit/c15583564)
- **opencode**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2374 [<samp>(035fb)</samp>](https://github.com/alchemy-run/distilled/commit/035fb1f35)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2511 [<samp>(1ef61)</samp>](https://github.com/alchemy-run/distilled/commit/1ef61d911)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2721 [<samp>(263fe)</samp>](https://github.com/alchemy-run/distilled/commit/263fede7f)
- **opensearch**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2164 [<samp>(cb12a)</samp>](https://github.com/alchemy-run/distilled/commit/cb12afe2b)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2464 [<samp>(0a174)</samp>](https://github.com/alchemy-run/distilled/commit/0a1747e44)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2505 [<samp>(f2e97)</samp>](https://github.com/alchemy-run/distilled/commit/f2e973ae6)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2744 [<samp>(ea459)</samp>](https://github.com/alchemy-run/distilled/commit/ea459bfdf)
- **ovh**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2726 [<samp>(7c6ea)</samp>](https://github.com/alchemy-run/distilled/commit/7c6ea2f2d)
- **planetscale**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2166 [<samp>(a6700)</samp>](https://github.com/alchemy-run/distilled/commit/a67000d65)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2254 [<samp>(d311b)</samp>](https://github.com/alchemy-run/distilled/commit/d311b0a4b)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2417 [<samp>(363ec)</samp>](https://github.com/alchemy-run/distilled/commit/363ecf322)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2739 [<samp>(1866d)</samp>](https://github.com/alchemy-run/distilled/commit/1866d33b7)
- **polar**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2231 [<samp>(0ca6c)</samp>](https://github.com/alchemy-run/distilled/commit/0ca6c98c0)
  - Pin Polar-Version, readable errors, webhook verification, live-found patches &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2602 [<samp>(ee06b)</samp>](https://github.com/alchemy-run/distilled/commit/ee06bd568)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2689 [<samp>(ec310)</samp>](https://github.com/alchemy-run/distilled/commit/ec3102bac)
- **polymarket**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2765 [<samp>(b65f4)</samp>](https://github.com/alchemy-run/distilled/commit/b65f4e59e)
- **porkbun**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2702 [<samp>(fab05)</samp>](https://github.com/alchemy-run/distilled/commit/fab054e16)
- **posthog**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2230 [<samp>(57f5a)</samp>](https://github.com/alchemy-run/distilled/commit/57f5a5647)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2421 [<samp>(39bd3)</samp>](https://github.com/alchemy-run/distilled/commit/39bd3b24e)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2681 [<samp>(1bc29)</samp>](https://github.com/alchemy-run/distilled/commit/1bc297059)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2816 [<samp>(ad35e)</samp>](https://github.com/alchemy-run/distilled/commit/ad35e8f45)
- **prisma**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2694 [<samp>(31548)</samp>](https://github.com/alchemy-run/distilled/commit/3154818e0)
- **railway**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2273 [<samp>(bc687)</samp>](https://github.com/alchemy-run/distilled/commit/bc687587c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2394 [<samp>(c339e)</samp>](https://github.com/alchemy-run/distilled/commit/c339e58b4)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2514 [<samp>(98e72)</samp>](https://github.com/alchemy-run/distilled/commit/98e724117)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2728 [<samp>(5ddc6)</samp>](https://github.com/alchemy-run/distilled/commit/5ddc663f1)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2855 [<samp>(a0ee5)</samp>](https://github.com/alchemy-run/distilled/commit/a0ee5a699)
- **remote**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2233 [<samp>(06f8f)</samp>](https://github.com/alchemy-run/distilled/commit/06f8fa89f)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2412 [<samp>(c4926)</samp>](https://github.com/alchemy-run/distilled/commit/c4926155c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2686 [<samp>(4513a)</samp>](https://github.com/alchemy-run/distilled/commit/4513a6497)
- **render**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2227 [<samp>(39503)</samp>](https://github.com/alchemy-run/distilled/commit/3950322bc)
  - Page listEnvGroups by its cursor, and type the plan refusals on environments &nbsp;-&nbsp; by **Juliaan** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2632 [<samp>(9fc6f)</samp>](https://github.com/alchemy-run/distilled/commit/9fc6fee26)
- **resend**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2712 [<samp>(7b8fb)</samp>](https://github.com/alchemy-run/distilled/commit/7b8fb49f7)
- **revenuecat**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2749 [<samp>(7c624)</samp>](https://github.com/alchemy-run/distilled/commit/7c624c82b)
- **scaleway**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2718 [<samp>(c1a21)</samp>](https://github.com/alchemy-run/distilled/commit/c1a21d5f7)
- **slack**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2238 [<samp>(5b775)</samp>](https://github.com/alchemy-run/distilled/commit/5b775f77c)
  - Type oauth.v2.access token_type as "bot" &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2019 [<samp>(affc7)</samp>](https://github.com/alchemy-run/distilled/commit/affc7ca63)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2368 [<samp>(cc5d5)</samp>](https://github.com/alchemy-run/distilled/commit/cc5d53c67)
- **sproutboat**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2688 [<samp>(078fb)</samp>](https://github.com/alchemy-run/distilled/commit/078fb426e)
- **stackit**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2267 [<samp>(77b29)</samp>](https://github.com/alchemy-run/distilled/commit/77b297328)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2403 [<samp>(e178d)</samp>](https://github.com/alchemy-run/distilled/commit/e178dad55)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2697 [<samp>(0eba2)</samp>](https://github.com/alchemy-run/distilled/commit/0eba247f9)
- **starburst-galaxy**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2698 [<samp>(e48d0)</samp>](https://github.com/alchemy-run/distilled/commit/e48d0cc35)
- **steel**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2235 [<samp>(20021)</samp>](https://github.com/alchemy-run/distilled/commit/20021e5bb)
- **stripe**:
  - Make LineItem.subscription optional &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2785 [<samp>(16284)</samp>](https://github.com/alchemy-run/distilled/commit/16284f6c5)
- **supabase**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2867 [<samp>(e51ea)</samp>](https://github.com/alchemy-run/distilled/commit/e51ea005d)
- **telegram**:
  - Upload files nested in InputMedia as attach:// parts &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2020 [<samp>(c6da5)</samp>](https://github.com/alchemy-run/distilled/commit/c6da5626a)
- **tencentcloud**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2232 [<samp>(2a50b)</samp>](https://github.com/alchemy-run/distilled/commit/2a50bae8d)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2513 [<samp>(89f93)</samp>](https://github.com/alchemy-run/distilled/commit/89f9386cb)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2693 [<samp>(56cce)</samp>](https://github.com/alchemy-run/distilled/commit/56cce7212)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2832 [<samp>(5a704)</samp>](https://github.com/alchemy-run/distilled/commit/5a704db87)
- **trigger-dev**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2742 [<samp>(28f92)</samp>](https://github.com/alchemy-run/distilled/commit/28f92ff86)
- **turbopuffer**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2838 [<samp>(18d2b)</samp>](https://github.com/alchemy-run/distilled/commit/18d2b2e92)
- **unkey**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2678 [<samp>(411be)</samp>](https://github.com/alchemy-run/distilled/commit/411befcec)
- **vercel**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2240 [<samp>(f3ec5)</samp>](https://github.com/alchemy-run/distilled/commit/f3ec5ff51)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2420 [<samp>(2dddd)</samp>](https://github.com/alchemy-run/distilled/commit/2dddd90a9)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2446 [<samp>(489dd)</samp>](https://github.com/alchemy-run/distilled/commit/489dd29d7)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2680 [<samp>(7f14b)</samp>](https://github.com/alchemy-run/distilled/commit/7f14b612d)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2830 [<samp>(b979d)</samp>](https://github.com/alchemy-run/distilled/commit/b979dc634)
- **whop**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2269 [<samp>(23516)</samp>](https://github.com/alchemy-run/distilled/commit/235163828)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2396 [<samp>(fbd2d)</samp>](https://github.com/alchemy-run/distilled/commit/fbd2de460)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2727 [<samp>(a7bbe)</samp>](https://github.com/alchemy-run/distilled/commit/a7bbeef55)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2863 [<samp>(b28cb)</samp>](https://github.com/alchemy-run/distilled/commit/b28cb59e9)
- **workos**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2275 [<samp>(acf88)</samp>](https://github.com/alchemy-run/distilled/commit/acf88a37f)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2461 [<samp>(c344a)</samp>](https://github.com/alchemy-run/distilled/commit/c344a90f0)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2768 [<samp>(c97c6)</samp>](https://github.com/alchemy-run/distilled/commit/c97c62a3e)
- **x**:
  - Decode an empty list page, which X answers without data &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2016 [<samp>(aedce)</samp>](https://github.com/alchemy-run/distilled/commit/aedce08d5)
  - Use the tweet names X answers with on lookups, timelines and search &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2015 [<samp>(90be4)</samp>](https://github.com/alchemy-run/distilled/commit/90be4671c)
- **zendesk**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2264 [<samp>(ae0af)</samp>](https://github.com/alchemy-run/distilled/commit/ae0aff495)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2724 [<samp>(8e54b)</samp>](https://github.com/alchemy-run/distilled/commit/8e54b87c2)

### &nbsp;&nbsp;&nbsp;🚀 Features

- **agent37**:
  - Add the Agent37 SDK &nbsp;-&nbsp; by **Patt O'Brien** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2331 [<samp>(bfc86)</samp>](https://github.com/alchemy-run/distilled/commit/bfc868ec1)
- **anthropic**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2118 [<samp>(3d0cf)</samp>](https://github.com/alchemy-run/distilled/commit/3d0cfc0d3)
  - Add the wag vault credential type &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2603 [<samp>(1282a)</samp>](https://github.com/alchemy-run/distilled/commit/1282a8810)
- **apache-superset**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2226 [<samp>(12795)</samp>](https://github.com/alchemy-run/distilled/commit/12795e817)
- **archil**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2372 [<samp>(c9f59)</samp>](https://github.com/alchemy-run/distilled/commit/c9f59ebe5)
- **argocd**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2733 [<samp>(51dd5)</samp>](https://github.com/alchemy-run/distilled/commit/51dd56b7c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2864 [<samp>(66478)</samp>](https://github.com/alchemy-run/distilled/commit/664787a92)
- **attio**:
  - Add the Attio SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2679 [<samp>(28765)</samp>](https://github.com/alchemy-run/distilled/commit/28765d69b)
- **aws**:
  - Update to the latest spec (Aurora database branches) &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2159 [<samp>(0901d)</samp>](https://github.com/alchemy-run/distilled/commit/0901dd34a)
- **axiom**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2778 [<samp>(325a4)</samp>](https://github.com/alchemy-run/distilled/commit/325a43cd8)
- **azure**:
  - Generate action groups, diagnostic settings and App Insights components &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2429 [<samp>(d435d)</samp>](https://github.com/alchemy-run/distilled/commit/d435d54f3)
  - FromClientAssertion credentials &nbsp;-&nbsp; by **sam** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2430 [<samp>(346a9)</samp>](https://github.com/alchemy-run/distilled/commit/346a99ffb)
- **bitbucket**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2466 [<samp>(d0609)</samp>](https://github.com/alchemy-run/distilled/commit/d06098648)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2780 [<samp>(d156e)</samp>](https://github.com/alchemy-run/distilled/commit/d156e84c7)
- **boat-dev**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2149 [<samp>(3e12c)</samp>](https://github.com/alchemy-run/distilled/commit/3e12cbf4d)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2401 [<samp>(d0583)</samp>](https://github.com/alchemy-run/distilled/commit/d05835064)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2507 [<samp>(f3bb8)</samp>](https://github.com/alchemy-run/distilled/commit/f3bb84f80)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2782 [<samp>(409c5)</samp>](https://github.com/alchemy-run/distilled/commit/409c5fc7b)
- **boxd**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2237 [<samp>(5a535)</samp>](https://github.com/alchemy-run/distilled/commit/5a53563f2)
- **braintrust**:
  - Add the Braintrust SDK &nbsp;-&nbsp; by **Minoo7** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2657 [<samp>(d6816)</samp>](https://github.com/alchemy-run/distilled/commit/d68160945)
- **browserbase**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2155 [<samp>(e9e67)</samp>](https://github.com/alchemy-run/distilled/commit/e9e6726e9)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2392 [<samp>(b2662)</samp>](https://github.com/alchemy-run/distilled/commit/b26626f60)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2730 [<samp>(bc7b5)</samp>](https://github.com/alchemy-run/distilled/commit/bc7b520e6)
- **circleci**:
  - Add the CircleCI SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2682 [<samp>(1ca1b)</samp>](https://github.com/alchemy-run/distilled/commit/1ca1b4eab)
- **clawhub**:
  - Add the ClawHub SDK &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2329 [<samp>(838fd)</samp>](https://github.com/alchemy-run/distilled/commit/838fdaedd)
- **clickhouse-cloud**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2405 [<samp>(8c07a)</samp>](https://github.com/alchemy-run/distilled/commit/8c07a9dcd)
- **cloudflare**:
  - Add hyperdrive createDatabaseSignature &nbsp;-&nbsp; by **jklinehamer**, **Claude** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1872 [<samp>(3a3f1)</samp>](https://github.com/alchemy-run/distilled/commit/3a3f1041c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2409 [<samp>(17428)</samp>](https://github.com/alchemy-run/distilled/commit/17428b10a)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2745 [<samp>(381d9)</samp>](https://github.com/alchemy-run/distilled/commit/381d96002)
- **clowder**:
  - Add the Clowder SDK &nbsp;-&nbsp; by **Razvan M.** in https://github.com/alchemy-run/distilled/issues/2761 [<samp>(77d81)</samp>](https://github.com/alchemy-run/distilled/commit/77d814029)
- **convex**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2248 [<samp>(986ee)</samp>](https://github.com/alchemy-run/distilled/commit/986eebcaf)
  - Add the code-push routes of a deployment &nbsp;-&nbsp; by **Nicu Chiciuc** in https://github.com/alchemy-run/distilled/issues/2599 [<samp>(7c410)</samp>](https://github.com/alchemy-run/distilled/commit/7c410a2fa)
- **coolify**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2247 [<samp>(4975d)</samp>](https://github.com/alchemy-run/distilled/commit/4975d469a)
- **core**:
  - Support numbered pagination without continuation tokens &nbsp;-&nbsp; by **Yuzu** in https://github.com/alchemy-run/distilled/issues/1801 [<samp>(5845b)</samp>](https://github.com/alchemy-run/distilled/commit/5845b101d)
- **customerio**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2521 [<samp>(3c6e1)</samp>](https://github.com/alchemy-run/distilled/commit/3c6e116ce)
- **daytona**:
  - Add the Daytona v2 API as @distilled.cloud/daytona/v2 &nbsp;-&nbsp; by **Minoo7**, **Claude**, **t** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2047 [<samp>(ef5cd)</samp>](https://github.com/alchemy-run/distilled/commit/ef5cdf351)
- **dev-to**:
  - Add the DEV SDK &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2422 [<samp>(99dff)</samp>](https://github.com/alchemy-run/distilled/commit/99dffc2a1)
- **digitalocean**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2243 [<samp>(84fbc)</samp>](https://github.com/alchemy-run/distilled/commit/84fbc007d)
- **docker**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2741 [<samp>(04108)</samp>](https://github.com/alchemy-run/distilled/commit/04108db45)
- **dokploy**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2234 [<samp>(083c8)</samp>](https://github.com/alchemy-run/distilled/commit/083c8d3be)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2362 [<samp>(d7522)</samp>](https://github.com/alchemy-run/distilled/commit/d7522490c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2767 [<samp>(788c8)</samp>](https://github.com/alchemy-run/distilled/commit/788c880ce)
- **doppler**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2756 [<samp>(48e59)</samp>](https://github.com/alchemy-run/distilled/commit/48e593392)
- **e2b**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2753 [<samp>(dd634)</samp>](https://github.com/alchemy-run/distilled/commit/dd63444e6)
- **elasticsearch**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2245 [<samp>(bc5dd)</samp>](https://github.com/alchemy-run/distilled/commit/bc5dd9fc7)
- **entire**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2460 [<samp>(534b6)</samp>](https://github.com/alchemy-run/distilled/commit/534b6311c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2508 [<samp>(39e88)</samp>](https://github.com/alchemy-run/distilled/commit/39e88c087)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2781 [<samp>(494cb)</samp>](https://github.com/alchemy-run/distilled/commit/494cb61e5)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2866 [<samp>(c47a8)</samp>](https://github.com/alchemy-run/distilled/commit/c47a81afa)
- **exa**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2443 [<samp>(ee638)</samp>](https://github.com/alchemy-run/distilled/commit/ee638e316)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2692 [<samp>(73726)</samp>](https://github.com/alchemy-run/distilled/commit/73726db8a)
- **executor**:
  - Add the Executor SDK &nbsp;-&nbsp; by **Patt O'Brien** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2332 [<samp>(8c1f6)</samp>](https://github.com/alchemy-run/distilled/commit/8c1f650b6)
- **expo-eas**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2752 [<samp>(1ad9d)</samp>](https://github.com/alchemy-run/distilled/commit/1ad9dd287)
- **fly-io**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2402 [<samp>(cc72d)</samp>](https://github.com/alchemy-run/distilled/commit/cc72d4bd8)
- **gcp**:
  - Upload files to the methods that declare mediaUpload &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2026 [<samp>(5b1b7)</samp>](https://github.com/alchemy-run/distilled/commit/5b1b7dbc1)
- **github**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2265 [<samp>(39b10)</samp>](https://github.com/alchemy-run/distilled/commit/39b10b5c9)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2380 [<samp>(69fcf)</samp>](https://github.com/alchemy-run/distilled/commit/69fcf4140)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2751 [<samp>(162ca)</samp>](https://github.com/alchemy-run/distilled/commit/162cac3b2)
- **google-workspace**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2225 [<samp>(aa2e7)</samp>](https://github.com/alchemy-run/distilled/commit/aa2e76d10)
- **grafana-cloud**:
  - Add the Grafana Cloud SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2636 [<samp>(4307b)</samp>](https://github.com/alchemy-run/distilled/commit/4307b4097)
- **growthbook**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2244 [<samp>(a1d27)</samp>](https://github.com/alchemy-run/distilled/commit/a1d270f2b)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2510 [<samp>(ea79c)</samp>](https://github.com/alchemy-run/distilled/commit/ea79ca1ce)
- **gusto**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2261 [<samp>(618f0)</samp>](https://github.com/alchemy-run/distilled/commit/618f024d7)
- **hashnode**:
  - Add the Hashnode SDK &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2426 [<samp>(f9708)</samp>](https://github.com/alchemy-run/distilled/commit/f9708b37d)
- **hetzner**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2763 [<samp>(32cd3)</samp>](https://github.com/alchemy-run/distilled/commit/32cd3db64)
- **hostinger**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2262 [<samp>(9dd6d)</samp>](https://github.com/alchemy-run/distilled/commit/9dd6d6391)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2857 [<samp>(09c78)</samp>](https://github.com/alchemy-run/distilled/commit/09c786510)
- **huggingface**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2249 [<samp>(b95d7)</samp>](https://github.com/alchemy-run/distilled/commit/b95d75475)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2397 [<samp>(ef29d)</samp>](https://github.com/alchemy-run/distilled/commit/ef29dc079)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2737 [<samp>(dfa85)</samp>](https://github.com/alchemy-run/distilled/commit/dfa859a3b)
- **hydradb**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2335 [<samp>(758da)</samp>](https://github.com/alchemy-run/distilled/commit/758dacfb8)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2706 [<samp>(26172)</samp>](https://github.com/alchemy-run/distilled/commit/261726b08)
- **infisical**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2442 [<samp>(e2f50)</samp>](https://github.com/alchemy-run/distilled/commit/e2f507a5e)
- **launchdarkly**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2754 [<samp>(654a2)</samp>](https://github.com/alchemy-run/distilled/commit/654a285c8)
- **limrun**:
  - Add the Limrun SDK &nbsp;-&nbsp; by **Patt O'Brien** in https://github.com/alchemy-run/distilled/issues/2333 [<samp>(453d8)</samp>](https://github.com/alchemy-run/distilled/commit/453d821b1)
- **linear**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2252 [<samp>(db45a)</samp>](https://github.com/alchemy-run/distilled/commit/db45ae29c)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2419 [<samp>(8e356)</samp>](https://github.com/alchemy-run/distilled/commit/8e356f394)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2703 [<samp>(f619a)</samp>](https://github.com/alchemy-run/distilled/commit/f619aa600)
- **mastodon**:
  - Add the Mastodon SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2295 [<samp>(fea60)</samp>](https://github.com/alchemy-run/distilled/commit/fea60f427)
- **mcp-registry**:
  - Add the MCP Registry SDK &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2524 [<samp>(547d9)</samp>](https://github.com/alchemy-run/distilled/commit/547d9bb7a)
- **mercury**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2242 [<samp>(1d570)</samp>](https://github.com/alchemy-run/distilled/commit/1d5709346)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2404 [<samp>(ff69f)</samp>](https://github.com/alchemy-run/distilled/commit/ff69f7c88)
- **meta-business**:
  - Add Targeting Search and the Ad Library API &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2281 [<samp>(0d8d5)</samp>](https://github.com/alchemy-run/distilled/commit/0d8d59a43)
  - Resumable video uploads to rupload.facebook.com &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2035 [<samp>(b2a24)</samp>](https://github.com/alchemy-run/distilled/commit/b2a24a7f6)
  - Add Facebook Login token exchange and debug_token &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2525 [<samp>(623d7)</samp>](https://github.com/alchemy-run/distilled/commit/623d7c10f)
- **meta-threads**:
  - Exchange the authorization code for a short-lived token &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2013 [<samp>(f008e)</samp>](https://github.com/alchemy-run/distilled/commit/f008eb7cf)
- **metabase**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2836 [<samp>(7cb23)</samp>](https://github.com/alchemy-run/distilled/commit/7cb23acbf)
- **microsoft-graph**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2255 [<samp>(92fd3)</samp>](https://github.com/alchemy-run/distilled/commit/92fd31ad7)
- **modal**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2516 [<samp>(7f049)</samp>](https://github.com/alchemy-run/distilled/commit/7f049c519)
- **mollie**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2177 [<samp>(c009f)</samp>](https://github.com/alchemy-run/distilled/commit/c009f7afb)
- **mongodb-atlas**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2114 [<samp>(9087a)</samp>](https://github.com/alchemy-run/distilled/commit/9087a89ae)
- **motherduck**:
  - Add the MotherDuck SDK &nbsp;-&nbsp; by **Damjan Znidarsic** in https://github.com/alchemy-run/distilled/issues/2801 [<samp>(ad81c)</samp>](https://github.com/alchemy-run/distilled/commit/ad81c7fdd)
- **multica**:
  - Add the Multica SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2523 [<samp>(ae874)</samp>](https://github.com/alchemy-run/distilled/commit/ae8741b32)
- **mux**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2723 [<samp>(d733f)</samp>](https://github.com/alchemy-run/distilled/commit/d733f2c17)
- **namespacelabs**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2701 [<samp>(c9684)</samp>](https://github.com/alchemy-run/distilled/commit/c9684a1e1)
- **neon**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2376 [<samp>(f5be7)</samp>](https://github.com/alchemy-run/distilled/commit/f5be7c03f)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2755 [<samp>(41c4e)</samp>](https://github.com/alchemy-run/distilled/commit/41c4e0b69)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2854 [<samp>(9676b)</samp>](https://github.com/alchemy-run/distilled/commit/9676b36ce)
- **opencode**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2259 [<samp>(5d796)</samp>](https://github.com/alchemy-run/distilled/commit/5d796b7d1)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2463 [<samp>(e3217)</samp>](https://github.com/alchemy-run/distilled/commit/e32179dee)
- **opensearch**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2250 [<samp>(a15c0)</samp>](https://github.com/alchemy-run/distilled/commit/a15c085b8)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2786 [<samp>(4dbe4)</samp>](https://github.com/alchemy-run/distilled/commit/4dbe478d9)
- **plaid**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2773 [<samp>(0770f)</samp>](https://github.com/alchemy-run/distilled/commit/0770fe360)
- **planetscale**:
  - Accept Cloudflare billing on createDatabase &nbsp;-&nbsp; by **jklinehamer**, **Claude** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1873 [<samp>(9c877)</samp>](https://github.com/alchemy-run/distilled/commit/9c8778743)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2465 [<samp>(81a51)</samp>](https://github.com/alchemy-run/distilled/commit/81a5192be)
- **polar**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2365 [<samp>(6511c)</samp>](https://github.com/alchemy-run/distilled/commit/6511c2a31)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2834 [<samp>(5e37a)</samp>](https://github.com/alchemy-run/distilled/commit/5e37af150)
- **polymarket**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2241 [<samp>(93e74)</samp>](https://github.com/alchemy-run/distilled/commit/93e74ac9b)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2398 [<samp>(1cddd)</samp>](https://github.com/alchemy-run/distilled/commit/1cddd3fa2)
- **porkbun**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2418 [<samp>(f9971)</samp>](https://github.com/alchemy-run/distilled/commit/f9971a00f)
- **posthog**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2445 [<samp>(4d038)</samp>](https://github.com/alchemy-run/distilled/commit/4d03898cb)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2519 [<samp>(8e515)</samp>](https://github.com/alchemy-run/distilled/commit/8e515f29a)
- **prisma**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2236 [<samp>(70124)</samp>](https://github.com/alchemy-run/distilled/commit/70124182f)
- **reddit-ads**:
  - Add the Reddit Ads SDK &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2423 [<samp>(6ee03)</samp>](https://github.com/alchemy-run/distilled/commit/6ee03ebe9)
- **remote**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2833 [<samp>(07700)</samp>](https://github.com/alchemy-run/distilled/commit/07700e59e)
- **render**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2690 [<samp>(7cabb)</samp>](https://github.com/alchemy-run/distilled/commit/7cabb00a2)
- **s2**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2369 [<samp>(2b2c8)</samp>](https://github.com/alchemy-run/distilled/commit/2b2c82f38)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2512 [<samp>(b9330)</samp>](https://github.com/alchemy-run/distilled/commit/b93301278)
- **scaleway**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2258 [<samp>(cfae7)</samp>](https://github.com/alchemy-run/distilled/commit/cfae71c83)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2858 [<samp>(be315)</samp>](https://github.com/alchemy-run/distilled/commit/be31504af)
- **shotstack**:
  - Add the Shotstack SDK &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2305 [<samp>(a838d)</samp>](https://github.com/alchemy-run/distilled/commit/a838df81a)
- **slack**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2696 [<samp>(e63c8)</samp>](https://github.com/alchemy-run/distilled/commit/e63c871a4)
- **snapchat**:
  - Add the Snapchat SDK with the Conversions API service &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2288 [<samp>(64cbf)</samp>](https://github.com/alchemy-run/distilled/commit/64cbf20b2)
  - Add the Ads and Public Profile services &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2300 [<samp>(bafd5)</samp>](https://github.com/alchemy-run/distilled/commit/bafd57ce6)
- **specs**:
  - Mirror the Daytona v2 contract in spec-mirror-daytona &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2279 [<samp>(b28b9)</samp>](https://github.com/alchemy-run/distilled/commit/b28b9d73d)
  - Mirror the Snap Ads and Public Profile API docs pages &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2299 [<samp>(707fe)</samp>](https://github.com/alchemy-run/distilled/commit/707fe17ff)
- **steel**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2695 [<samp>(24de1)</samp>](https://github.com/alchemy-run/distilled/commit/24de159e9)
- **tailscale**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2239 [<samp>(605d1)</samp>](https://github.com/alchemy-run/distilled/commit/605d1d5ac)
- **tiktok-business**:
  - Add organic Business Account comment operations &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2207 [<samp>(00390)</samp>](https://github.com/alchemy-run/distilled/commit/00390a7a9)
- **tinybird**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2719 [<samp>(57a05)</samp>](https://github.com/alchemy-run/distilled/commit/57a059878)
- **twitch**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2776 [<samp>(56bc3)</samp>](https://github.com/alchemy-run/distilled/commit/56bc34082)
- **upload**:
  - Add the upload package; s3 upload uses it &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2285 [<samp>(ba0fe)</samp>](https://github.com/alchemy-run/distilled/commit/ba0fea3b8)
- **vanta**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2229 [<samp>(962d7)</samp>](https://github.com/alchemy-run/distilled/commit/962d74a2a)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2416 [<samp>(a55a9)</samp>](https://github.com/alchemy-run/distilled/commit/a55a9e415)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2687 [<samp>(350e8)</samp>](https://github.com/alchemy-run/distilled/commit/350e8348d)
- **vercel**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2520 [<samp>(8bda6)</samp>](https://github.com/alchemy-run/distilled/commit/8bda65738)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2775 [<samp>(56664)</samp>](https://github.com/alchemy-run/distilled/commit/56664ecfd)
- **verified**:
  - Add the Verified SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2051 [<samp>(0ac40)</samp>](https://github.com/alchemy-run/distilled/commit/0ac40fca6)
- **viber**:
  - Add the Viber REST Bot API and Channels Post API SDK &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2025 [<samp>(f85cb)</samp>](https://github.com/alchemy-run/distilled/commit/f85cb4454)
- **whop**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2462 [<samp>(ddd84)</samp>](https://github.com/alchemy-run/distilled/commit/ddd84e590)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2509 [<samp>(df1e2)</samp>](https://github.com/alchemy-run/distilled/commit/df1e2bf76)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2783 [<samp>(5a439)</samp>](https://github.com/alchemy-run/distilled/commit/5a439949d)
- **workos**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2395 [<samp>(43b2f)</samp>](https://github.com/alchemy-run/distilled/commit/43b2fda02)
- **zendesk**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2852 [<samp>(ed7c7)</samp>](https://github.com/alchemy-run/distilled/commit/ed7c75eda)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- Share webhook verification, HMAC, hex and base64 through core &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2631 [<samp>(356ef)</samp>](https://github.com/alchemy-run/distilled/commit/356eff26d)
- Credentials call their token endpoints through generated operations &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2645 [<samp>(3d4ef)</samp>](https://github.com/alchemy-run/distilled/commit/3d4ef752e)
- **archil**:
  - Fail with ProcessError on a socket frame that is no event &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2788 [<samp>(acb5f)</samp>](https://github.com/alchemy-run/distilled/commit/acb5f56db)
- **aws**:
  - Name the cause when an `aws login` refresh fails &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2628 [<samp>(c2a3e)</samp>](https://github.com/alchemy-run/distilled/commit/c2a3eccb5)
  - Fetch SSO role credentials through the generated operation &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2627 [<samp>(e1e3b)</samp>](https://github.com/alchemy-run/distilled/commit/e1e3ba096)
  - Send the SSO portal call to the profile's SSO region &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2643 [<samp>(a8bc7)</samp>](https://github.com/alchemy-run/distilled/commit/a8bc7e84f)
  - Share one credentials cache across builds of a lazily loaded provider layer &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2792 [<samp>(51294)</samp>](https://github.com/alchemy-run/distilled/commit/512949021)
  - **bedrock-agentcore**:
    - Sign streaming payloads with their hash &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2391 [<samp>(cf485)</samp>](https://github.com/alchemy-run/distilled/commit/cf4852b06)
  - **ec2**:
    - Type virtual edge network availability errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1884 [<samp>(49f90)</samp>](https://github.com/alchemy-run/distilled/commit/49f908c9f)
    - Type the secondary network ACL entitlement errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2633 [<samp>(67489)</samp>](https://github.com/alchemy-run/distilled/commit/674897576)
  - **xray**:
    - Type the PENDING refusal of UpdateTraceSegmentDestination &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2161 [<samp>(e4423)</samp>](https://github.com/alchemy-run/distilled/commit/e4423d787)
- **aws,s3**:
  - Send operations the model marks unsigned without a signature &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2772 [<samp>(e90e1)</samp>](https://github.com/alchemy-run/distilled/commit/e90e1b353)
- **boat-dev**:
  - Refuse a negative or NaN webhook tolerance &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2644 [<samp>(2c9a7)</samp>](https://github.com/alchemy-run/distilled/commit/2c9a7a677)
- **cloudflare**:
  - Type Hyperdrive's network timeout as HyperdriveOriginUnavailable &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2604 [<samp>(2bda5)</samp>](https://github.com/alchemy-run/distilled/commit/2bda57aff)
  - Send Images uploads as multipart/form-data &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/2606 [<samp>(99e8c)</samp>](https://github.com/alchemy-run/distilled/commit/99e8c7b66)
  - Send observability.redact_query_string on dispatch namespace script uploads &nbsp;-&nbsp; by **Zach Bimson** in https://github.com/alchemy-run/distilled/issues/2658 [<samp>(03189)</samp>](https://github.com/alchemy-run/distilled/commit/03189b472)
  - Check unions against their case shapes &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2638 [<samp>(609fb)</samp>](https://github.com/alchemy-run/distilled/commit/609fb49d5)
- **codegen**:
  - Keep the oneOf members of a request body with base properties &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2791 [<samp>(4e561)</samp>](https://github.com/alchemy-run/distilled/commit/4e561185a)
- **core**:
  - Obey Effect's tracing switches for trace headers and operation spans &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2292 [<samp>(6a192)</samp>](https://github.com/alchemy-run/distilled/commit/6a19253dc)
- **core,s3**:
  - Say "half of a character" where two errors said "lone UTF-16 surrogate" &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2629 [<samp>(df627)</samp>](https://github.com/alchemy-run/distilled/commit/df627cc88)
- **gcp**:
  - Send alt=json on every request &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2637 [<samp>(ead68)</samp>](https://github.com/alchemy-run/distilled/commit/ead683b13)
  - Add the optional fields query member to every operation &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2771 [<samp>(2cd41)</samp>](https://github.com/alchemy-run/distilled/commit/2cd41ad47)
- **github**:
  - Type the deploy key, workflow permission and org ruleset plan errors &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/2640 [<samp>(5213c)</samp>](https://github.com/alchemy-run/distilled/commit/5213c10a3)
- **linkedin**:
  - Escape the parentheses of a Rest.li path key &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2042 [<samp>(ae8d6)</samp>](https://github.com/alchemy-run/distilled/commit/ae8d61d10)
  - Page comment lists, and read a ugcPost's share statistics &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2044 [<samp>(35a23)</samp>](https://github.com/alchemy-run/distilled/commit/35a2318c1)
  - Accept actor on deleteSocialActionComment and decode all reactionSummaries keys &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2294 [<samp>(ab58c)</samp>](https://github.com/alchemy-run/distilled/commit/ab58cf0d3)
- **meta-business**:
  - Send a Redacted query value as its text &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2031 [<samp>(750a2)</samp>](https://github.com/alchemy-run/distilled/commit/750a279bf)
- **meta-threads,tiktok-business**:
  - Send a Redacted query value as its text &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2286 [<samp>(ec36a)</samp>](https://github.com/alchemy-run/distilled/commit/ec36a37f8)
- **motherduck**:
  - Type the members the MCP tools return beyond their reference pages &nbsp;-&nbsp; by **Damjan Znidarsic** in https://github.com/alchemy-run/distilled/issues/2869 [<samp>(c1e85)</samp>](https://github.com/alchemy-run/distilled/commit/c1e8522be)
- **multica**:
  - Accept the optional and nullable request fields the server reads &nbsp;-&nbsp; by **David Rowe** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2529 [<samp>(59532)</samp>](https://github.com/alchemy-run/distilled/commit/59532311e)
- **railway**:
  - Type the BAD_USER_INPUT volume create throttle as RailwayRateLimited &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/2639 [<samp>(12879)</samp>](https://github.com/alchemy-run/distilled/commit/1287940a8)
- **s3**:
  - Fail a 2xx rest-xml body that is an <Error> or another document &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2805 [<samp>(6193b)</samp>](https://github.com/alchemy-run/distilled/commit/6193b78cb)
- **specs**:
  - Stop fetching the removed unifi carrier-fabric spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2290 [<samp>(a5763)</samp>](https://github.com/alchemy-run/distilled/commit/a57638069)
  - Fetch the spacetimedb HTTP docs from the official GitHub repo &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2370 [<samp>(a688b)</samp>](https://github.com/alchemy-run/distilled/commit/a688b9ee2)
  - Retry dropped connections in the launchdarkly spec fetch &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2504 [<samp>(d45f2)</samp>](https://github.com/alchemy-run/distilled/commit/d45f2f579)
  - Fetch the entire Core spec from us.auth.entire.io &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2674 [<samp>(0fe3b)</samp>](https://github.com/alchemy-run/distilled/commit/0fe3bbe30)
  - Fetch the cloudflare docs from their llms.txt page index &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2675 [<samp>(68528)</samp>](https://github.com/alchemy-run/distilled/commit/68528b01f)
  - Mirror cloudflare's openapi.json &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2795 [<samp>(4a071)</samp>](https://github.com/alchemy-run/distilled/commit/4a0719922)

### &nbsp;&nbsp;&nbsp;🏎 Performance

- **core**: Encode base64 about 5x faster, more where the engine has an encoder &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2630 [<samp>(7de17)</samp>](https://github.com/alchemy-run/distilled/commit/7de170d67)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.23...HEAD)

---

## v1.0.0-rc.23

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- **apache-superset**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2071 [<samp>(10e12)</samp>](https://github.com/alchemy-run/distilled/commit/10e12154a)
- **auth0**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2153 [<samp>(b6dff)</samp>](https://github.com/alchemy-run/distilled/commit/b6dffd7f9)
- **clickhouse-cloud**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2110 [<samp>(12df3)</samp>](https://github.com/alchemy-run/distilled/commit/12df33d23)
- **coinbase**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2120 [<samp>(5d872)</samp>](https://github.com/alchemy-run/distilled/commit/5d872fd5c)
- **infisical**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2076 [<samp>(fe293)</samp>](https://github.com/alchemy-run/distilled/commit/fe2932bd5)
- **mercury**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2116 [<samp>(dee38)</samp>](https://github.com/alchemy-run/distilled/commit/dee380a90)
- **polar**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2123 [<samp>(5d7bb)</samp>](https://github.com/alchemy-run/distilled/commit/5d7bb37fe)
- **posthog**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2077 [<samp>(a58f7)</samp>](https://github.com/alchemy-run/distilled/commit/a58f72ab6)
- **remote**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2081 [<samp>(853d2)</samp>](https://github.com/alchemy-run/distilled/commit/853d24be0)
- **revenuecat**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2117 [<samp>(2b239)</samp>](https://github.com/alchemy-run/distilled/commit/2b239bc7f)
- **trigger-dev**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2115 [<samp>(8aa44)</samp>](https://github.com/alchemy-run/distilled/commit/8aa441dc2)
- **vercel**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2074 [<samp>(e69fc)</samp>](https://github.com/alchemy-run/distilled/commit/e69fcce24)
- **wechat**: Rename wechat-official-account to wechat &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2050 [<samp>(34622)</samp>](https://github.com/alchemy-run/distilled/commit/3462224a4)

### &nbsp;&nbsp;&nbsp;🚀 Features

- **digitalocean**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2113 [<samp>(13e9d)</samp>](https://github.com/alchemy-run/distilled/commit/13e9db627)
- **exa**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2119 [<samp>(14695)</samp>](https://github.com/alchemy-run/distilled/commit/14695939d)
- **fly-io**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2078 [<samp>(95d4f)</samp>](https://github.com/alchemy-run/distilled/commit/95d4fda2f)
- **google-workspace**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2075 [<samp>(faefb)</samp>](https://github.com/alchemy-run/distilled/commit/faefb2ffd)
- **growthbook**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2107 [<samp>(2fbe0)</samp>](https://github.com/alchemy-run/distilled/commit/2fbe03dff)
- **modal**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2109 [<samp>(c513e)</samp>](https://github.com/alchemy-run/distilled/commit/c513e84b2)
- **mollie**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2072 [<samp>(db2ac)</samp>](https://github.com/alchemy-run/distilled/commit/db2acf4f2)
- **notion**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2106 [<samp>(2c21f)</samp>](https://github.com/alchemy-run/distilled/commit/2c21f74c5)
- **prisma**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2121 [<samp>(02880)</samp>](https://github.com/alchemy-run/distilled/commit/02880a84d)
- **render**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2080 [<samp>(76a8e)</samp>](https://github.com/alchemy-run/distilled/commit/76a8e4278)
- **tencentcloud**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2083 [<samp>(2f86f)</samp>](https://github.com/alchemy-run/distilled/commit/2f86f202c)
- **typesense**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2079 [<samp>(6d12a)</samp>](https://github.com/alchemy-run/distilled/commit/6d12a3bc3)
- **vanta**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2082 [<samp>(e9b57)</samp>](https://github.com/alchemy-run/distilled/commit/e9b57272f)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **release**: Resume a release at the current version &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2053 [<samp>(929c4)</samp>](https://github.com/alchemy-run/distilled/commit/929c49442)
- **specs**: Authenticate the stackit spec fetch to the GitHub API &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2105 [<samp>(bc17b)</samp>](https://github.com/alchemy-run/distilled/commit/bc17bfa92)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.22...HEAD)

---

## v1.0.0-rc.22

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- **aws**: Update to spec-mirror-aws 2026-11-30 (S3 Tables PutRows, Glue glossaries) &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1874 [<samp>(9024f)</samp>](https://github.com/alchemy-run/distilled/commit/9024f86c0)
- **azure**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2001 [<samp>(37c81)</samp>](https://github.com/alchemy-run/distilled/commit/37c81285f)
- **dokploy**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1968 [<samp>(952a6)</samp>](https://github.com/alchemy-run/distilled/commit/952a6a1fc)
- **elasticsearch**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1974 [<samp>(9b7df)</samp>](https://github.com/alchemy-run/distilled/commit/9b7dff502)
- **entire**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1979 [<samp>(e04fd)</samp>](https://github.com/alchemy-run/distilled/commit/e04fded1d)
- **gcp**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2006 [<samp>(72d49)</samp>](https://github.com/alchemy-run/distilled/commit/72d494679)
- **huggingface**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1995 [<samp>(a9ae7)</samp>](https://github.com/alchemy-run/distilled/commit/a9ae71c9d)
- **intercom**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1971 [<samp>(8cd9e)</samp>](https://github.com/alchemy-run/distilled/commit/8cd9e0fdf)
- **opencode**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1977 [<samp>(66d4f)</samp>](https://github.com/alchemy-run/distilled/commit/66d4f4dfa)
- **opensearch**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1997 [<samp>(5a5d7)</samp>](https://github.com/alchemy-run/distilled/commit/5a5d73bc8)
- **planetscale**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1998 [<samp>(d050a)</samp>](https://github.com/alchemy-run/distilled/commit/d050ae58c)
- **polar**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1969 [<samp>(dc4f1)</samp>](https://github.com/alchemy-run/distilled/commit/dc4f18d51)
- **posthog**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1999 [<samp>(4fff4)</samp>](https://github.com/alchemy-run/distilled/commit/4fff42779)
- **railway**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1991 [<samp>(545a4)</samp>](https://github.com/alchemy-run/distilled/commit/545a410ef)
- **remote**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1975 [<samp>(80d51)</samp>](https://github.com/alchemy-run/distilled/commit/80d51f9e6)
- **slack**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1984 [<samp>(4ec66)</samp>](https://github.com/alchemy-run/distilled/commit/4ec66f711)
- **stackit**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1965 [<samp>(01ba9)</samp>](https://github.com/alchemy-run/distilled/commit/01ba9dbad)
- **tencentcloud**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1962 [<samp>(d9d5e)</samp>](https://github.com/alchemy-run/distilled/commit/d9d5e9d4a)
- **unkey**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1957 [<samp>(c52b6)</samp>](https://github.com/alchemy-run/distilled/commit/c52b643d8)
- **vercel**: Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1959 [<samp>(6523e)</samp>](https://github.com/alchemy-run/distilled/commit/6523e0c61)

### &nbsp;&nbsp;&nbsp;🚀 Features

- **anthropic**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1981 [<samp>(177df)</samp>](https://github.com/alchemy-run/distilled/commit/177dfb195)
- **apache-superset**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1963 [<samp>(d9f3d)</samp>](https://github.com/alchemy-run/distilled/commit/d9f3da084)
- **auth0**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1996 [<samp>(c1154)</samp>](https://github.com/alchemy-run/distilled/commit/c11544646)
- **aws**:
  - Signer, a service that signs requests in place of the local key &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1328 [<samp>(ea846)</samp>](https://github.com/alchemy-run/distilled/commit/ea846953b)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2004 [<samp>(37650)</samp>](https://github.com/alchemy-run/distilled/commit/376507ec9)
- **boat-dev**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1978 [<samp>(c0125)</samp>](https://github.com/alchemy-run/distilled/commit/c01251af5)
- **cloudflare**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2005 [<samp>(55582)</samp>](https://github.com/alchemy-run/distilled/commit/55582050d)
- **coinflow**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2002 [<samp>(b90be)</samp>](https://github.com/alchemy-run/distilled/commit/b90be0da5)
- **convex**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1976 [<samp>(8a106)</samp>](https://github.com/alchemy-run/distilled/commit/8a106ff08)
- **digitalocean**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1986 [<samp>(a5ac8)</samp>](https://github.com/alchemy-run/distilled/commit/a5ac8a79f)
- **expo-eas**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1970 [<samp>(23a56)</samp>](https://github.com/alchemy-run/distilled/commit/23a56b703)
- **fly-io**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1973 [<samp>(d8e9b)</samp>](https://github.com/alchemy-run/distilled/commit/d8e9b0449)
- **github**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2003 [<samp>(a3eeb)</samp>](https://github.com/alchemy-run/distilled/commit/a3eebd7fa)
- **growthbook**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1972 [<samp>(471b2)</samp>](https://github.com/alchemy-run/distilled/commit/471b22571)
- **hetzner**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1992 [<samp>(ca419)</samp>](https://github.com/alchemy-run/distilled/commit/ca41906bf)
- **hostinger**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1990 [<samp>(ce2ce)</samp>](https://github.com/alchemy-run/distilled/commit/ce2cef666)
- **infisical**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1966 [<samp>(8d1af)</samp>](https://github.com/alchemy-run/distilled/commit/8d1af79e0)
- **launchdarkly**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1993 [<samp>(41695)</samp>](https://github.com/alchemy-run/distilled/commit/41695b0e7)
- **line**:
  - Add the LINE Messaging API SDK &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2024 [<samp>(05bb5)</samp>](https://github.com/alchemy-run/distilled/commit/05bb5a1e6)
- **linear**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1988 [<samp>(15522)</samp>](https://github.com/alchemy-run/distilled/commit/15522ee6f)
- **linkedin**:
  - Add the LinkedIn SDK &nbsp;-&nbsp; by **Maxime** in https://github.com/alchemy-run/distilled/issues/2029 [<samp>(aa334)</samp>](https://github.com/alchemy-run/distilled/commit/aa334178d)
- **mercury**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1985 [<samp>(f3abe)</samp>](https://github.com/alchemy-run/distilled/commit/f3abed874)
- **meta-threads**:
  - Add the Meta Threads SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1869 [<samp>(36c47)</samp>](https://github.com/alchemy-run/distilled/commit/36c4770dd)
- **modal**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1983 [<samp>(ba3b5)</samp>](https://github.com/alchemy-run/distilled/commit/ba3b51076)
- **n8n**:
  - Add the n8n SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2043 [<samp>(12da6)</samp>](https://github.com/alchemy-run/distilled/commit/12da64b09)
- **notion**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1987 [<samp>(80966)</samp>](https://github.com/alchemy-run/distilled/commit/8096697cf)
- **pinterest**:
  - Add the Pinterest SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1879 [<samp>(df5d0)</samp>](https://github.com/alchemy-run/distilled/commit/df5d04f4d)
- **porkbun**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1964 [<samp>(86a69)</samp>](https://github.com/alchemy-run/distilled/commit/86a690441)
- **render**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1960 [<samp>(d4996)</samp>](https://github.com/alchemy-run/distilled/commit/d49961773)
- **scaleway**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1989 [<samp>(1bcfa)</samp>](https://github.com/alchemy-run/distilled/commit/1bcfa31d5)
- **starburst-galaxy**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1982 [<samp>(f7201)</samp>](https://github.com/alchemy-run/distilled/commit/f72017bdd)
- **steel**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1961 [<samp>(3315f)</samp>](https://github.com/alchemy-run/distilled/commit/3315f9543)
- **supabase**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/2000 [<samp>(9e2c8)</samp>](https://github.com/alchemy-run/distilled/commit/9e2c8de56)
- **tiktok-business**:
  - Add the TikTok API for Business SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1880 [<samp>(c078b)</samp>](https://github.com/alchemy-run/distilled/commit/c078bf5a2)
- **trigger-dev**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1967 [<samp>(16261)</samp>](https://github.com/alchemy-run/distilled/commit/16261db4e)
- **vanta**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1958 [<samp>(3942e)</samp>](https://github.com/alchemy-run/distilled/commit/3942e81e5)
- **wechat-official-account**:
  - Add the WeChat Official Account SDK &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2028 [<samp>(ae349)</samp>](https://github.com/alchemy-run/distilled/commit/ae349bd73)
  - Add the WeChat Official Account SDK &nbsp;-&nbsp; by **Maxime** and **Michael K** in https://github.com/alchemy-run/distilled/issues/2028 [<samp>(7f6fc)</samp>](https://github.com/alchemy-run/distilled/commit/7f6fcd60c)
- **whop**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1980 [<samp>(89a66)</samp>](https://github.com/alchemy-run/distilled/commit/89a66846f)
- **workos**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1994 [<samp>(86e20)</samp>](https://github.com/alchemy-run/distilled/commit/86e20bf19)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **aws**:
  - **iotsitewise**: Send history and aggregate query dates as epoch seconds &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1868 [<samp>(94008)</samp>](https://github.com/alchemy-run/distilled/commit/94008558c)
- **railway**:
  - Type customDomainDelete's operation-in-progress refusal &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1871 [<samp>(c8b70)</samp>](https://github.com/alchemy-run/distilled/commit/c8b700170)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.21...HEAD)

---

## v1.0.0-rc.21

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- Package roots stop re-exporting every service &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1250 [<samp>(16a98)</samp>](https://github.com/alchemy-run/distilled/commit/16a983a17)
- Bump effect to ^4.1.4 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1248 [<samp>(16fda)</samp>](https://github.com/alchemy-run/distilled/commit/16fdae4f6)
- Deliver sensitive members as Redacted in 8 more SDKs &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1432 [<samp>(681cf)</samp>](https://github.com/alchemy-run/distilled/commit/681cf2a93)
- Declare service and protocol errors in the SDKs with their own protocol &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1317 [<samp>(c3e19)</samp>](https://github.com/alchemy-run/distilled/commit/c3e197f81)
- Declare service and protocol errors in the REST SDKs &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1318 [<samp>(8be6e)</samp>](https://github.com/alchemy-run/distilled/commit/8be6e2d8c)
- Declare service errors in the seven SDKs added on main &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1420 [<samp>(63e0d)</samp>](https://github.com/alchemy-run/distilled/commit/63e0dfacb)
- Check configured values when the credentials layer is built &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1464 [<samp>(6a5c8)</samp>](https://github.com/alchemy-run/distilled/commit/6a5c8be0d)
- Return a download's Content-Type with its bytes &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1471 [<samp>(8bf36)</samp>](https://github.com/alchemy-run/distilled/commit/8bf36fe8f)
- Read and check every SDK's configuration when its layer is built &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1506 [<samp>(9c930)</samp>](https://github.com/alchemy-run/distilled/commit/9c930d02c)
- Regenerate every SDK from the latest spec mirrors &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1570 [<samp>(15665)</samp>](https://github.com/alchemy-run/distilled/commit/156659ace)
- Peer effect on 4.1.x and bump to 4.1.7 &nbsp;-&nbsp; by **Rahul Mishra** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1685 [<samp>(dffd6)</samp>](https://github.com/alchemy-run/distilled/commit/dffd61f14)
- **adyen**:
  - Stop redacting the tax calculation token &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1476 [<samp>(44fb4)</samp>](https://github.com/alchemy-run/distilled/commit/44fb474df)
- **anthropic**:
  - Move beta modules to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1518 [<samp>(a51b2)</samp>](https://github.com/alchemy-run/distilled/commit/a51b2f42d)
- **anthropic,polymarket,tailscale**:
  - Regenerate three responses the spec marks nullable &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1321 [<samp>(27854)</samp>](https://github.com/alchemy-run/distilled/commit/27854abad)
- **apache-superset**:
  - Stop redacting the dataset purge impact token &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1477 [<samp>(1cb48)</samp>](https://github.com/alchemy-run/distilled/commit/1cb484119)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1720 [<samp>(841a9)</samp>](https://github.com/alchemy-run/distilled/commit/841a91a4f)
- **auth0**:
  - Move Early Access operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1545 [<samp>(02973)</samp>](https://github.com/alchemy-run/distilled/commit/02973ed9f)
- **aws**:
  - Type UnsupportedOperation on ec2 StopInstances &nbsp;-&nbsp; by **Rohan Godha** in https://github.com/alchemy-run/distilled/issues/1171 [<samp>(0cdb4)</samp>](https://github.com/alchemy-run/distilled/commit/0cdb4a7a3)
  - Update to spec-mirror-aws 2026-11-14 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1214 [<samp>(744c6)</samp>](https://github.com/alchemy-run/distilled/commit/744c620fd)
  - Remove the dead patch/spec-schema export &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1249 [<samp>(38838)</samp>](https://github.com/alchemy-run/distilled/commit/38838c4d4)
  - EC2 capacity and vCPU quota errors on RunInstances and StartInstances &nbsp;-&nbsp; by **Rohan Godha** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1239 [<samp>(dc711)</samp>](https://github.com/alchemy-run/distilled/commit/dc711856c)
  - Regenerate from the pinned spec mirror &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1435 [<samp>(d1f3d)</samp>](https://github.com/alchemy-run/distilled/commit/d1f3dbc8e)
  - Redact STS session tokens and Signin access keys &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1436 [<samp>(b2f42)</samp>](https://github.com/alchemy-run/distilled/commit/b2f4282b2)
- **aws,gcp,posthog,whop**:
  - Delete 33 abandoned service modules; generate prunes them and CI checks &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1451 [<samp>(34472)</samp>](https://github.com/alchemy-run/distilled/commit/34472e97d)
- **aws,s3**:
  - Base64-encode @mediaType header strings &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1282 [<samp>(9b0a7)</samp>](https://github.com/alchemy-run/distilled/commit/9b0a754b5)
  - Keep null elements of @sparse lists and maps &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1285 [<samp>(91624)</samp>](https://github.com/alchemy-run/distilled/commit/91624452f)
  - Declare service and protocol errors &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1324 [<samp>(6fe17)</samp>](https://github.com/alchemy-run/distilled/commit/6fe178b4d)
- **axiom**:
  - Move x-axiom-preview operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1546 [<samp>(624b8)</samp>](https://github.com/alchemy-run/distilled/commit/624b81df4)
- **azure**:
  - Type 17 more ARM errors &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1402 [<samp>(2439f)</samp>](https://github.com/alchemy-run/distilled/commit/2439f80ae)
  - Data planes, Entra ID credential providers, nextLink pagination (code) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/976 [<samp>(42e9e)</samp>](https://github.com/alchemy-run/distilled/commit/42e9e71a9)
  - Drop 5 polymorphism patches the union converter replaced; Synapse database properties in PascalCase (patches only) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1425 [<samp>(3dc8a)</samp>](https://github.com/alchemy-run/distilled/commit/3dc8a6367)
  - Delete the stale portal and planetarycomputer modules &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1446 [<samp>(a846f)</samp>](https://github.com/alchemy-run/distilled/commit/a846feba9)
  - Drop 7 more polymorphism patches the union converter replaced (patches only) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1443 [<samp>(fbac3)</samp>](https://github.com/alchemy-run/distilled/commit/fbac32067)
- **azure,microsoft-graph**:
  - Declare service errors; read protocol errors from the type &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1422 [<samp>(be8c4)</samp>](https://github.com/alchemy-run/distilled/commit/be8c4aefc)
- **boat-dev**:
  - Type Boat's documented error codes as their own errors &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1192 [<samp>(fbed6)</samp>](https://github.com/alchemy-run/distilled/commit/fbed63d41)
  - Accept the partial cancelled Sandbox &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1242 [<samp>(1d55e)</samp>](https://github.com/alchemy-run/distilled/commit/1d55ea639)
  - Type out_of_capacity; retry the hourly start limit after Retry-After &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1263 [<samp>(8f6f5)</samp>](https://github.com/alchemy-run/distilled/commit/8f6f543b8)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1670 [<samp>(98d3a)</samp>](https://github.com/alchemy-run/distilled/commit/98d3a2d90)
- **clerk**:
  - Move the platform module to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1521 [<samp>(5cea9)</samp>](https://github.com/alchemy-run/distilled/commit/5cea9f4bb)
  - Move Beta Features operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1548 [<samp>(a569a)</samp>](https://github.com/alchemy-run/distilled/commit/a569a1960)
- **clickhouse-cloud**:
  - Move the all-Beta modules to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1524 [<samp>(1c5a4)</samp>](https://github.com/alchemy-run/distilled/commit/1c5a4dd07)
- **cloudflare**:
  - Remove ignored conditional headers from R2 getBucketObject &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1191 [<samp>(d29b5)</samp>](https://github.com/alchemy-run/distilled/commit/d29b5bce8)
  - Send Worker binding props and json with their keys as written &nbsp;-&nbsp; by **Thijs Koerselman** and **Michael K** in https://github.com/alchemy-run/distilled/issues/992 [<samp>(566d4)</samp>](https://github.com/alchemy-run/distilled/commit/566d49607)
  - Send a Worker export's cache as cache, not cache_options &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1300 [<samp>(538f0)</samp>](https://github.com/alchemy-run/distilled/commit/538f092bb)
  - Type user.verifyToken's 401 code 1000 as InvalidApiToken &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1310 [<samp>(54890)</samp>](https://github.com/alchemy-run/distilled/commit/548907733)
  - Type the workers_builds trigger and build-variable lists &nbsp;-&nbsp; by **Shane Daniel** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1345 [<samp>(9ce02)</samp>](https://github.com/alchemy-run/distilled/commit/9ce02eccf)
  - Type zone setting values again &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1362 [<samp>(2f019)</samp>](https://github.com/alchemy-run/distilled/commit/2f019377f)
  - Redact API token values &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1442 [<samp>(36843)</samp>](https://github.com/alchemy-run/distilled/commit/3684394c6)
  - Redact the rolled API token value &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1447 [<samp>(970da)</samp>](https://github.com/alchemy-run/distilled/commit/970da5165)
  - Mark identity provider, TSIG and storage secrets sensitive &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1450 [<samp>(7231f)</samp>](https://github.com/alchemy-run/distilled/commit/7231f7773)
  - Move beta operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1541 [<samp>(45707)</samp>](https://github.com/alchemy-run/distilled/commit/457074bf2)
  - Mark secrets with the shared name rule &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1645 [<samp>(42c4d)</samp>](https://github.com/alchemy-run/distilled/commit/42c4df4b3)
- **cloudflare,modal,github,gcp**:
  - Declare service and protocol errors &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1315 [<samp>(6a59c)</samp>](https://github.com/alchemy-run/distilled/commit/6a59c11de)
- **codegen**:
  - Convert OpenAPI discriminated subtypes into unions &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1216 [<samp>(481c4)</samp>](https://github.com/alchemy-run/distilled/commit/481c46718)
  - Type the errors a Smithy service declares for every operation &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1223 [<samp>(695c2)</samp>](https://github.com/alchemy-run/distilled/commit/695c288a2)
- **codegen,clickhouse-cloud**:
  - Place unstable operations under unstable/ one by one &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1527 [<samp>(04c54)</samp>](https://github.com/alchemy-run/distilled/commit/04c54e048)
- **codegen,gcp,google-workspace**:
  - Place modules by the smithy.api#unstable trait &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1513 [<samp>(7adff)</samp>](https://github.com/alchemy-run/distilled/commit/7adff3e37)
- **coinbase**:
  - Move beta-tier operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1537 [<samp>(dec5f)</samp>](https://github.com/alchemy-run/distilled/commit/dec5f4fef)
- **coinflow**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1323 [<samp>(a09ac)</samp>](https://github.com/alchemy-run/distilled/commit/a09aca72e)
  - Stop redacting crypto token symbols &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1475 [<samp>(64ca5)</samp>](https://github.com/alchemy-run/distilled/commit/64ca52adb)
- **convex**:
  - Type the integration routes' log-stream errors &nbsp;-&nbsp; by **Christian Stamati** in https://github.com/alchemy-run/distilled/issues/1141 [<samp>(514c8)</samp>](https://github.com/alchemy-run/distilled/commit/514c8650e)
  - Type the errors of a deploy key used outside its scope &nbsp;-&nbsp; by **Christian Stamati** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1174 [<samp>(cf9e5)</samp>](https://github.com/alchemy-run/distilled/commit/cf9e5fdfe)
  - Move beta operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1534 [<samp>(7f2db)</samp>](https://github.com/alchemy-run/distilled/commit/7f2dbdef0)
- **coolify**:
  - Regenerate from the 2026-11-25 spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1500 [<samp>(e29b8)</samp>](https://github.com/alchemy-run/distilled/commit/e29b81735)
  - Type database responses, environment uuids and the errors alchemy's provider hits &nbsp;-&nbsp; by **jensdev**, **Claude Opus 5.5** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1497 [<samp>(4459f)</samp>](https://github.com/alchemy-run/distilled/commit/4459f536e)
- **core**:
  - Keep a JSON null response body as null &nbsp;-&nbsp; by **mattespapier** and **Michael K** in https://github.com/alchemy-run/distilled/issues/947 [<samp>(446b5)</samp>](https://github.com/alchemy-run/distilled/commit/446b55ead)
  - Make the gRPC transports Effect-native &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1313 [<samp>(e3974)</samp>](https://github.com/alchemy-run/distilled/commit/e3974df7e)
  - Cache credentials without one request waiting on another &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1382 [<samp>(aeda2)</samp>](https://github.com/alchemy-run/distilled/commit/aeda2985a)
  - Refuse an empty path label &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1431 [<samp>(f910a)</samp>](https://github.com/alchemy-run/distilled/commit/f910aaf27)
  - Send an empty segment for an omitted optional label &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1445 [<samp>(12cb8)</samp>](https://github.com/alchemy-run/distilled/commit/12cb80ebe)
  - Declare errors on the operation, the service and the protocol &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1278 [<samp>(db459)</samp>](https://github.com/alchemy-run/distilled/commit/db459da58)
  - Remove the protocol layer form &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1423 [<samp>(3927c)</samp>](https://github.com/alchemy-run/distilled/commit/3927ce895)
  - SdkError is in the error type of the operations API.make builds &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1479 [<samp>(92700)</samp>](https://github.com/alchemy-run/distilled/commit/92700541e)
  - Stream binary downloads and uploads in the REST protocol &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1514 [<samp>(7746d)</samp>](https://github.com/alchemy-run/distilled/commit/7746db948)
- **core,archil,daytona,cloudflare**:
  - One helper to check and encode path labels &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1404 [<samp>(afc5e)</samp>](https://github.com/alchemy-run/distilled/commit/afc5e5d77)
- **core,dev,s3,aws**:
  - Fill idempotency tokens in core for every SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1381 [<samp>(42b93)</samp>](https://github.com/alchemy-run/distilled/commit/42b93438c)
- **core,expo-eas,fly-io**:
  - Generate EAS and Fly GraphQL as Query SDKs &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1201 [<samp>(4284c)</samp>](https://github.com/alchemy-run/distilled/commit/4284c23d9)
- **core,s3**:
  - Never buffer or retry a caller's stream body &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1390 [<samp>(87a7e)</samp>](https://github.com/alchemy-run/distilled/commit/87a7e9afa)
- **datadog**:
  - Move x-unstable operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1533 [<samp>(c29c7)</samp>](https://github.com/alchemy-run/distilled/commit/c29c76989)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1761 [<samp>(05d80)</samp>](https://github.com/alchemy-run/distilled/commit/05d80a78e)
- **dev**:
  - Mark secrets by head noun, spec flags, params and maps &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1433 [<samp>(23f21)</samp>](https://github.com/alchemy-run/distilled/commit/23f217b85)
- **dev,aws,entire,whop,squarespace,mollie**:
  - Make operation-input idempotency tokens optional &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1386 [<samp>(57593)</samp>](https://github.com/alchemy-run/distilled/commit/575937f64)
- **dev,core**:
  - Type an error's body with the schema the spec documents &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1266 [<samp>(6c4f9)</samp>](https://github.com/alchemy-run/distilled/commit/6c4f9dba1)
- **dev,modal,boxd**:
  - Mark proto string secrets with the shared name rule &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1481 [<samp>(60751)</samp>](https://github.com/alchemy-run/distilled/commit/607514f31)
- **digitalocean**:
  - Typed errors, required fields and Spaces S3 keys for the Alchemy provider &nbsp;-&nbsp; by **sam** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1128 [<samp>(c319a)</samp>](https://github.com/alchemy-run/distilled/commit/c319a76e1)
  - Move [Public Preview] operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1549 [<samp>(1b923)</samp>](https://github.com/alchemy-run/distilled/commit/1b9234916)
- **digitalocean,cloudflare**:
  - One Spaces key and one R2 token lookup for concurrent calls &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1678 [<samp>(0d30b)</samp>](https://github.com/alchemy-run/distilled/commit/0d30b54a4)
- **discord**:
  - Typed not-found and application errors, redacted webhook tokens &nbsp;-&nbsp; by **sam** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1359 [<samp>(8de68)</samp>](https://github.com/alchemy-run/distilled/commit/8de6812e3)
  - Redact group DM access tokens &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1438 [<samp>(d94ce)</samp>](https://github.com/alchemy-run/distilled/commit/d94ce22e6)
- **e2b**:
  - Move the unstable module to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1519 [<samp>(171ee)</samp>](https://github.com/alchemy-run/distilled/commit/171ee5a63)
  - Move /unstable/ operations to unstable/ one by one &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1544 [<samp>(2d5e5)</samp>](https://github.com/alchemy-run/distilled/commit/2d5e56723)
- **elasticsearch**:
  - Move Beta and Experimental operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1536 [<samp>(7f14c)</samp>](https://github.com/alchemy-run/distilled/commit/7f14c73b8)
- **entire**:
  - Move the experimental module to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1523 [<samp>(f4284)</samp>](https://github.com/alchemy-run/distilled/commit/f4284fbe3)
  - Move x-entire-experimental operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1539 [<samp>(288b5)</samp>](https://github.com/alchemy-run/distilled/commit/288b57d98)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1754 [<samp>(53e23)</samp>](https://github.com/alchemy-run/distilled/commit/53e23ed5c)
- **exa**:
  - Move x-exa-lifecycle beta operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1551 [<samp>(14f21)</samp>](https://github.com/alchemy-run/distilled/commit/14f211626)
- **fly-io**:
  - Give Sprites its own credentials and never mint a token &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1641 [<samp>(02f94)</samp>](https://github.com/alchemy-run/distilled/commit/02f945ee7)
- **gcp**:
  - Rename parameters that hid a body field with a different value &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1363 [<samp>(f0b37)</samp>](https://github.com/alchemy-run/distilled/commit/f0b37d720)
  - Mark Chrome connector API keys and Play Integrity tokens sensitive &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1452 [<samp>(38c5d)</samp>](https://github.com/alchemy-run/distilled/commit/38c5daf7f)
  - Mark secrets with the shared name rule &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1644 [<samp>(ea1bd)</samp>](https://github.com/alchemy-run/distilled/commit/ea1bd1929)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1673 [<samp>(cead7)</samp>](https://github.com/alchemy-run/distilled/commit/cead748e5)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1764 [<samp>(09958)</samp>](https://github.com/alchemy-run/distilled/commit/099584fb9)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1844 [<samp>(5e629)</samp>](https://github.com/alchemy-run/distilled/commit/5e629df99)
- **gcp,coinbase,polymarket**:
  - Fail a malformed configured value at setup &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1429 [<samp>(62982)</samp>](https://github.com/alchemy-run/distilled/commit/62982d7b1)
- **gcp,google-workspace**:
  - Read error envelope fields with core instead of tacking them on &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1255 [<samp>(eb622)</samp>](https://github.com/alchemy-run/distilled/commit/eb62291aa)
  - Drop the error fields reason and domain, which nothing filled &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1256 [<samp>(53683)</samp>](https://github.com/alchemy-run/distilled/commit/53683f8df)
  - Check path labels the way core does &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1408 [<samp>(af01d)</samp>](https://github.com/alchemy-run/distilled/commit/af01dc071)
- **gcp,google-workspace,kubernetes**:
  - Flatten request bodies into input fields &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1200 [<samp>(5343a)</samp>](https://github.com/alchemy-run/distilled/commit/5343aa115)
- **github**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1762 [<samp>(4396a)</samp>](https://github.com/alchemy-run/distilled/commit/4396ab026)
- **google-workspace**:
  - Mark secrets with the shared name rule &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1628 [<samp>(613d8)</samp>](https://github.com/alchemy-run/distilled/commit/613d8284d)
- **hostinger**:
  - Move x-scalar-stability experimental operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1552 [<samp>(8cf46)</samp>](https://github.com/alchemy-run/distilled/commit/8cf46e03d)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1648 [<samp>(b0a48)</samp>](https://github.com/alchemy-run/distilled/commit/b0a488066)
- **huggingface**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1669 [<samp>(79418)</samp>](https://github.com/alchemy-run/distilled/commit/79418a66b)
- **infisical**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1722 [<samp>(70842)</samp>](https://github.com/alchemy-run/distilled/commit/7084264a7)
- **inngest**:
  - Accept X-Inngest-Env per call or as a layer, and type live-observed app and env errors &nbsp;-&nbsp; by **Patt O'Brien** and **Michael K** in https://github.com/alchemy-run/distilled/issues/834 [<samp>(d3242)</samp>](https://github.com/alchemy-run/distilled/commit/d32425b85)
  - Move x-beta operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1538 [<samp>(6a166)</samp>](https://github.com/alchemy-run/distilled/commit/6a166719c)
- **jira**:
  - Move x-experimental operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1540 [<samp>(ef9aa)</samp>](https://github.com/alchemy-run/distilled/commit/ef9aaf762)
- **kubernetes**:
  - Send patch bodies under a patch media type &nbsp;-&nbsp; by **Ahmed Hesham Abdelkader** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1001 [<samp>(06fb2)</samp>](https://github.com/alchemy-run/distilled/commit/06fb2aace)
  - Move alpha/beta-only API group modules to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1517 [<samp>(c38e7)</samp>](https://github.com/alchemy-run/distilled/commit/c38e7ae0e)
  - Move alpha and beta API version operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1532 [<samp>(1d595)</samp>](https://github.com/alchemy-run/distilled/commit/1d595186d)
- **launchdarkly**:
  - Move beta operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1554 [<samp>(cbc4f)</samp>](https://github.com/alchemy-run/distilled/commit/cbc4f79a4)
- **mailchimp,namespacelabs,coinflow**:
  - Declare service and protocol errors &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1325 [<samp>(94fa4)</samp>](https://github.com/alchemy-run/distilled/commit/94fa4847b)
- **modal**:
  - Fail with AuthTokenError when Modal's auth token can't be fetched &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1303 [<samp>(583c9)</samp>](https://github.com/alchemy-run/distilled/commit/583c925d3)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1733 [<samp>(ccc38)</samp>](https://github.com/alchemy-run/distilled/commit/ccc382027)
- **mongodb-atlas,onepassword**:
  - Exchange the OAuth token through the caller's HttpClient &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1308 [<samp>(df292)</samp>](https://github.com/alchemy-run/distilled/commit/df2921d0a)
- **mux**:
  - Type duplicate webhook addresses, require webhook data, redact the master URL &nbsp;-&nbsp; by **Dave Kiss**, **Claude Opus 5.5** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1501 [<samp>(f4858)</samp>](https://github.com/alchemy-run/distilled/commit/f48580dc1)
- **namespacelabs**:
  - Move v1beta and experimental modules to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1520 [<samp>(99909)</samp>](https://github.com/alchemy-run/distilled/commit/99909d5c9)
- **neon**:
  - Move x-stability-level beta and alpha operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1531 [<samp>(0abb8)</samp>](https://github.com/alchemy-run/distilled/commit/0abb8d11b)
  - Read NEON_API_KEY when the layer is built; add a CI check for rule 18 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1503 [<samp>(849b6)</samp>](https://github.com/alchemy-run/distilled/commit/849b6082d)
- **netbird**:
  - Move x-experimental operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1535 [<samp>(467a4)</samp>](https://github.com/alchemy-run/distilled/commit/467a429df)
- **okta**:
  - Move Early Access operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1543 [<samp>(a3b50)</samp>](https://github.com/alchemy-run/distilled/commit/a3b506fd1)
- **onepassword**:
  - Redact vault item field values &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1637 [<samp>(9a3c5)</samp>](https://github.com/alchemy-run/distilled/commit/9a3c50f58)
- **opencode**:
  - Move experimental operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1529 [<samp>(9bbf7)</samp>](https://github.com/alchemy-run/distilled/commit/9bbf753ad)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1795 [<samp>(4277a)</samp>](https://github.com/alchemy-run/distilled/commit/4277aa9f7)
- **opensearch**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1841 [<samp>(9c51d)</samp>](https://github.com/alchemy-run/distilled/commit/9c51d6801)
- **plaid**:
  - Redact access token and report token lists &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1437 [<samp>(3b3c2)</samp>](https://github.com/alchemy-run/distilled/commit/3b3c2e838)
  - Move /beta/ operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1547 [<samp>(c6188)</samp>](https://github.com/alchemy-run/distilled/commit/c61889033)
- **polar**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1603 [<samp>(e3986)</samp>](https://github.com/alchemy-run/distilled/commit/e39866d07)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1727 [<samp>(25239)</samp>](https://github.com/alchemy-run/distilled/commit/25239ba77)
- **posthog**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1607 [<samp>(239c0)</samp>](https://github.com/alchemy-run/distilled/commit/239c0666d)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1739 [<samp>(87644)</samp>](https://github.com/alchemy-run/distilled/commit/8764496d4)
- **prisma**:
  - Type the RoutingUrl refusals, on the 2026-11-21 spec &nbsp;-&nbsp; by **Will Madden**, **willbot** and **Claude Opus 5.5** in https://github.com/alchemy-run/distilled/issues/1348 [<samp>(d5b77)</samp>](https://github.com/alchemy-run/distilled/commit/d5b773ff1)
  - Add the no_domain_ownership state to RoutingUrl responses &nbsp;-&nbsp; by **willbot** in https://github.com/alchemy-run/distilled/issues/1508 [<samp>(41aed)</samp>](https://github.com/alchemy-run/distilled/commit/41aed530d)
  - Move experimental operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1555 [<samp>(99ca9)</samp>](https://github.com/alchemy-run/distilled/commit/99ca9b3d8)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1825 [<samp>(784b9)</samp>](https://github.com/alchemy-run/distilled/commit/784b9e12b)
- **proxmox**:
  - Mark path labels required &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1444 [<samp>(ffab6)</samp>](https://github.com/alchemy-run/distilled/commit/ffab686d9)
  - Redact login and console tickets &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1480 [<samp>(fc4aa)</samp>](https://github.com/alchemy-run/distilled/commit/fc4aa20bb)
- **questrade**:
  - Redeem the refresh token through the caller's HttpClient &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1680 [<samp>(eea0c)</samp>](https://github.com/alchemy-run/distilled/commit/eea0cb869)
- **railway**:
  - Redact the variables map that variables and variablesForServiceDeployment return &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1643 [<samp>(df8ee)</samp>](https://github.com/alchemy-run/distilled/commit/df8eeb3f2)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1664 [<samp>(3893b)</samp>](https://github.com/alchemy-run/distilled/commit/3893bb580)
- **remote**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1602 [<samp>(3e669)</samp>](https://github.com/alchemy-run/distilled/commit/3e66969c4)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1719 [<samp>(ac00c)</samp>](https://github.com/alchemy-run/distilled/commit/ac00cb369)
- **render**:
  - Redact env var values and secret file contents &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1635 [<samp>(84b22)</samp>](https://github.com/alchemy-run/distilled/commit/84b2282bb)
- **resend**:
  - Regenerate from the resend-openapi spec; add Inboxes and Suppressions, type errors, verify webhooks &nbsp;-&nbsp; by **mattespapier** and **Michael K** in https://github.com/alchemy-run/distilled/issues/998 [<samp>(49556)</samp>](https://github.com/alchemy-run/distilled/commit/495569df2)
- **revenuecat**:
  - Move x-release-status beta operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1550 [<samp>(69e06)</samp>](https://github.com/alchemy-run/distilled/commit/69e063771)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1613 [<samp>(f0e5f)</samp>](https://github.com/alchemy-run/distilled/commit/f0e5f8f44)
- **rivet**:
  - Type a 404 without x-rivet-ray-id as EngineNotReady &nbsp;-&nbsp; by **sam**, **Michael K** and **voiys** in https://github.com/alchemy-run/distilled/issues/1360 [<samp>(bcbbd)</samp>](https://github.com/alchemy-run/distilled/commit/bcbbde7b9)
- **s3**:
  - Remove the unreachable event stream fallback that passed undecoded events through &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1301 [<samp>(46028)</samp>](https://github.com/alchemy-run/distilled/commit/460281c46)
- **s3,aws**:
  - Send an Effect stream request body in the caller's fiber &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1258 [<samp>(ff141)</samp>](https://github.com/alchemy-run/distilled/commit/ff141f300)
  - Read a streaming response body as the HttpClient's Effect stream &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1262 [<samp>(9f5a9)</samp>](https://github.com/alchemy-run/distilled/commit/9f5a90d2c)
  - Run input event stream uploads in the operation's fiber; ban Effect.run* &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1257 [<samp>(b53e6)</samp>](https://github.com/alchemy-run/distilled/commit/b53e6ea7a)
  - Keep empty strings, blobs and prefix-header maps in responses &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1272 [<samp>(252b6)</samp>](https://github.com/alchemy-run/distilled/commit/252b695e2)
  - Read an empty XML list or map element as [] or {} &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1293 [<samp>(33384)</samp>](https://github.com/alchemy-run/distilled/commit/33384294d)
- **scaleway**:
  - Move alpha and beta API version modules to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1516 [<samp>(ee252)</samp>](https://github.com/alchemy-run/distilled/commit/ee2524d9c)
- **sentry**:
  - Move x-sentry-experimental operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1542 [<samp>(934ce)</samp>](https://github.com/alchemy-run/distilled/commit/934ce34bd)
- **sproutboat**:
  - Regenerate from the new spec &nbsp;-&nbsp; by **Andrea Bruno**, **Claude Opus 5.5** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1473 [<samp>(10c80)</samp>](https://github.com/alchemy-run/distilled/commit/10c803ad2)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1829 [<samp>(4c9dc)</samp>](https://github.com/alchemy-run/distilled/commit/4c9dcaa7b)
- **stackit**:
  - Move alpha and beta product modules to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1522 [<samp>(98cdf)</samp>](https://github.com/alchemy-run/distilled/commit/98cdfaf05)
- **starburst-galaxy**:
  - Type updatePolicy's scopes as the scopes createPolicy takes &nbsp;-&nbsp; by **digicoder** in https://github.com/alchemy-run/distilled/issues/1203 [<samp>(ba3ce)</samp>](https://github.com/alchemy-run/distilled/commit/ba3ceb16a)
- **steel**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1601 [<samp>(078cc)</samp>](https://github.com/alchemy-run/distilled/commit/078cc089f)
- **stripe**:
  - Clear Customer locales, page and type v2 event destinations &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1169 [<samp>(86dec)</samp>](https://github.com/alchemy-run/distilled/commit/86deccb0d)
  - Account context in credentials, pinned API version; remove withRequestOptions &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1190 [<samp>(63ab8)</samp>](https://github.com/alchemy-run/distilled/commit/63ab82684)
- **supabase**:
  - Move experimental, Beta and Alpha operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1553 [<samp>(f183b)</samp>](https://github.com/alchemy-run/distilled/commit/f183b28ed)
  - Redact the database password (db_pass) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1636 [<samp>(39093)</samp>](https://github.com/alchemy-run/distilled/commit/39093b359)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1757 [<samp>(d1cd4)</samp>](https://github.com/alchemy-run/distilled/commit/d1cd40da7)
- **tailscale**:
  - Move Alpha operations to unstable/ &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1530 [<samp>(689d3)</samp>](https://github.com/alchemy-run/distilled/commit/689d3bbe3)
- **tailscale,starburst-galaxy,mongodb-atlas,onepassword,questrade**:
  - A failed token request is TokenRequestFailed &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1483 [<samp>(c44d9)</samp>](https://github.com/alchemy-run/distilled/commit/c44d9f3af)
- **tencentcloud**:
  - Mark database, CKafka and Bastion Host credentials sensitive &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1454 [<samp>(f6dd3)</samp>](https://github.com/alchemy-run/distilled/commit/f6dd37d8d)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1604 [<samp>(766dc)</samp>](https://github.com/alchemy-run/distilled/commit/766dcd0ad)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1828 [<samp>(97f3b)</samp>](https://github.com/alchemy-run/distilled/commit/97f3b704a)
- **tencentcloud,proxmox**:
  - Mark secrets with the shared name rule &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1478 [<samp>(6ef9a)</samp>](https://github.com/alchemy-run/distilled/commit/6ef9a424b)
- **unifi**:
  - Replace apiKey with fromApiKey({ apiKey, console }) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1470 [<samp>(80697)</samp>](https://github.com/alchemy-run/distilled/commit/806974038)
  - Remove consoleLayer, localConsole and remoteConsole &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1484 [<samp>(efbfe)</samp>](https://github.com/alchemy-run/distilled/commit/efbfec27c)
  - Take the cloud origin from the credentials &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1504 [<samp>(15073)</samp>](https://github.com/alchemy-run/distilled/commit/150739ee6)
- **vercel**:
  - Redact environment variable values &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1434 [<samp>(a4f7c)</samp>](https://github.com/alchemy-run/distilled/commit/a4f7cb635)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1599 [<samp>(199de)</samp>](https://github.com/alchemy-run/distilled/commit/199de8189)
- **whop**:
  - Generate from the one openapi.json Whop publishes &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1571 [<samp>(0b1e2)</samp>](https://github.com/alchemy-run/distilled/commit/0b1e28219)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1667 [<samp>(08fa2)</samp>](https://github.com/alchemy-run/distilled/commit/08fa2bed4)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1843 [<samp>(3a8b8)</samp>](https://github.com/alchemy-run/distilled/commit/3a8b88360)

### &nbsp;&nbsp;&nbsp;🚀 Features

- **argocd**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1668 [<samp>(eb4a7)</samp>](https://github.com/alchemy-run/distilled/commit/eb4a780e4)
- **aws**:
  - Mark AWS's retryable error codes, long-poll back-off &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/932 and https://github.com/alchemy-run/distilled/issues/1154 [<samp>(86ab8)</samp>](https://github.com/alchemy-run/distilled/commit/86ab811bd)
  - Type SES events (bounce, complaint, delivery, …) from the EventBridge registry &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1175 [<samp>(5e6d3)</samp>](https://github.com/alchemy-run/distilled/commit/5e6d33aeb)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1763 [<samp>(6e0f3)</samp>](https://github.com/alchemy-run/distilled/commit/6e0f35f84)
  - **lambda**: GPU managed instances, typed capacity provider create errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1357 [<samp>(73376)</samp>](https://github.com/alchemy-run/distilled/commit/73376caeb)
- **axiom**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1760 [<samp>(95076)</samp>](https://github.com/alchemy-run/distilled/commit/95076a747)
- **azure**:
  - Hand-written specs for Service Bus, Event Hubs, Cosmos DB NoSQL, Kudu and Durable Task &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1415 [<samp>(932fb)</samp>](https://github.com/alchemy-run/distilled/commit/932fbf11b)
- **bitbucket**:
  - Add the Bitbucket Cloud SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1486 [<samp>(9c685)</samp>](https://github.com/alchemy-run/distilled/commit/9c6850779)
- **bluesky**:
  - Add the Bluesky SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1862 [<samp>(63e59)</samp>](https://github.com/alchemy-run/distilled/commit/63e5973e4)
- **boat-dev**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1758 [<samp>(3a9c1)</samp>](https://github.com/alchemy-run/distilled/commit/3a9c13f4a)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1796 [<samp>(58d9b)</samp>](https://github.com/alchemy-run/distilled/commit/58d9b9dc3)
- **boxd**:
  - Add the boxd SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1181 [<samp>(9cc20)</samp>](https://github.com/alchemy-run/distilled/commit/9cc204aa5)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1619 [<samp>(b1507)</samp>](https://github.com/alchemy-run/distilled/commit/b15070809)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1732 [<samp>(f2754)</samp>](https://github.com/alchemy-run/distilled/commit/f2754df03)
- **browserbase**:
  - Add the Browserbase SDK &nbsp;-&nbsp; by **Cillian Barron**, **Claude Opus 5.5** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1349 [<samp>(f6d59)</samp>](https://github.com/alchemy-run/distilled/commit/f6d59832e)
- **clerk**:
  - Add the Clerk Platform API &nbsp;-&nbsp; by **Wyatt Johnson** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1188 [<samp>(e1913)</samp>](https://github.com/alchemy-run/distilled/commit/e19135abd)
- **clickhouse-cloud**:
  - Add the ClickHouse Cloud SDK &nbsp;-&nbsp; by **digicoder** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1166 [<samp>(9ffab)</samp>](https://github.com/alchemy-run/distilled/commit/9ffabe034)
- **cloudflare**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1672 [<samp>(27b22)</samp>](https://github.com/alchemy-run/distilled/commit/27b22ad21)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1765 [<samp>(1eac4)</samp>](https://github.com/alchemy-run/distilled/commit/1eac41a77)
- **codegen**:
  - Distilled.retry#policy trait, DynamoDB 25ms / 4 attempts &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/932 and https://github.com/alchemy-run/distilled/issues/1153 [<samp>(84c13)</samp>](https://github.com/alchemy-run/distilled/commit/84c13c3a5)
- **convex**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1646 [<samp>(f63c0)</samp>](https://github.com/alchemy-run/distilled/commit/f63c007c7)
- **core**:
  - GRPC-Web in the gRPC protocol &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1180 [<samp>(64a3e)</samp>](https://github.com/alchemy-run/distilled/commit/64a3e062f)
  - Errors keep their response body and headers, and the server's retry hint &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1252 [<samp>(ad006)</samp>](https://github.com/alchemy-run/distilled/commit/ad00603ef)
  - Cap gRPC message size, settable per call and per scope &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1461 [<samp>(7ab2b)</samp>](https://github.com/alchemy-run/distilled/commit/7ab2b9b37)
- **core,boat-dev**:
  - Stream attachCommand's ndjson output &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1113 [<samp>(9b262)</samp>](https://github.com/alchemy-run/distilled/commit/9b262f390)
  - Stream executeSandboxCommand when its input asks &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1195 [<samp>(d7f2e)</samp>](https://github.com/alchemy-run/distilled/commit/d7f2e4752)
- **core,dev,iceberg**:
  - UUIDv7 idempotency keys where the API requires them &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1385 [<samp>(d44bd)</samp>](https://github.com/alchemy-run/distilled/commit/d44bd8fd2)
- **core,digitalocean**:
  - Name an operation's host; resolve it from credentials &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1164 [<samp>(494fe)</samp>](https://github.com/alchemy-run/distilled/commit/494fe4a0c)
- **core,s3**:
  - ToEffect rebuilds Effect's Date, Duration, Uint8Array and Redacted &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1243 [<samp>(665ea)</samp>](https://github.com/alchemy-run/distilled/commit/665ea3b61)
- **core,stripe**:
  - Bracket query style; Stripe builds requests with core &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1187 [<samp>(61a6f)</samp>](https://github.com/alchemy-run/distilled/commit/61a6f9edb)
- **customerio**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1824 [<samp>(639da)</samp>](https://github.com/alchemy-run/distilled/commit/639dab516)
- **dev**:
  - Fill Idempotency-Key headers automatically in every SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1383 [<samp>(aad23)</samp>](https://github.com/alchemy-run/distilled/commit/aad23270d)
- **dev,cloudflare**:
  - Mark Idempotency-Key headers in finalizeConvert, for every converter &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1384 [<samp>(60b8d)</samp>](https://github.com/alchemy-run/distilled/commit/60b8d6198)
- **digitalocean**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1737 [<samp>(c5cf0)</samp>](https://github.com/alchemy-run/distilled/commit/c5cf07dc8)
- **docker**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1717 [<samp>(c18fb)</samp>](https://github.com/alchemy-run/distilled/commit/c18fbe850)
- **e2b**:
  - Run envd calls as a user, per call or with a RunAsUser layer &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1528 [<samp>(c0c59)</samp>](https://github.com/alchemy-run/distilled/commit/c0c59b9d2)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1627 [<samp>(ee86c)</samp>](https://github.com/alchemy-run/distilled/commit/ee86c1336)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1734 [<samp>(4ece1)</samp>](https://github.com/alchemy-run/distilled/commit/4ece122f9)
- **elasticsearch**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1626 [<samp>(4d070)</samp>](https://github.com/alchemy-run/distilled/commit/4d070abe1)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1731 [<samp>(e80b2)</samp>](https://github.com/alchemy-run/distilled/commit/e80b289fe)
- **entire**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1666 [<samp>(aa01a)</samp>](https://github.com/alchemy-run/distilled/commit/aa01a930f)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1794 [<samp>(4d08f)</samp>](https://github.com/alchemy-run/distilled/commit/4d08fe7d6)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1840 [<samp>(a4d4e)</samp>](https://github.com/alchemy-run/distilled/commit/a4d4ee5b6)
- **expo-eas**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1730 [<samp>(7391a)</samp>](https://github.com/alchemy-run/distilled/commit/7391ade77)
- **fly-io**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1597 [<samp>(e6d09)</samp>](https://github.com/alchemy-run/distilled/commit/e6d0988e4)
- **gcp**:
  - Retry numbers from googleapis service configs &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/932 and https://github.com/alchemy-run/distilled/issues/1161 [<samp>(1fee6)</samp>](https://github.com/alchemy-run/distilled/commit/1fee677fd)
  - No retries where googleapis configs say none &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/932 and https://github.com/alchemy-run/distilled/issues/1211 [<samp>(fea59)</samp>](https://github.com/alchemy-run/distilled/commit/fea59207d)
  - Act as a Workspace user with fromServiceAccountKey subject &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1511 [<samp>(0cc46)</samp>](https://github.com/alchemy-run/distilled/commit/0cc46c1ee)
  - FromImpersonatedServiceAccount, to act as a Workspace user without a key file &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1512 [<samp>(b0706)</samp>](https://github.com/alchemy-run/distilled/commit/b0706bec3)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1798 [<samp>(b62da)</samp>](https://github.com/alchemy-run/distilled/commit/b62da6707)
  - Add Google Business Profile v4 (mybusiness_v4) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1859 [<samp>(ec14b)</samp>](https://github.com/alchemy-run/distilled/commit/ec14b4f92)
  - Google Ads request headers, README and secret marks (googleads_v26) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1860 [<samp>(e73d5)</samp>](https://github.com/alchemy-run/distilled/commit/e73d547f7)
- **github**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1649 [<samp>(96e74)</samp>](https://github.com/alchemy-run/distilled/commit/96e744fc3)
- **google-workspace**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1728 [<samp>(43215)</samp>](https://github.com/alchemy-run/distilled/commit/43215c412)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1773 [<samp>(637ac)</samp>](https://github.com/alchemy-run/distilled/commit/637ac7817)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1831 [<samp>(d4ebc)</samp>](https://github.com/alchemy-run/distilled/commit/d4ebc4317)
- **grafana**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1663 [<samp>(49ead)</samp>](https://github.com/alchemy-run/distilled/commit/49eaddbfd)
- **hostinger**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1823 [<samp>(2620a)</samp>](https://github.com/alchemy-run/distilled/commit/2620a9a6b)
- **huggingface**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1756 [<samp>(1d900)</samp>](https://github.com/alchemy-run/distilled/commit/1d900b1f8)
- **hydradb**:
  - Add the HydraDB SDK &nbsp;-&nbsp; by **digicoder** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1220 [<samp>(88a34)</samp>](https://github.com/alchemy-run/distilled/commit/88a34682d)
- **iceberg**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1726 [<samp>(d6a1d)</samp>](https://github.com/alchemy-run/distilled/commit/d6a1d8fa6)
- **infisical**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1600 [<samp>(6a190)</samp>](https://github.com/alchemy-run/distilled/commit/6a190ecd7)
- **inngest**:
  - Generate the v1 REST API with typed webhook errors &nbsp;-&nbsp; by **Patt O'Brien** and **Michael K** in https://github.com/alchemy-run/distilled/issues/835 [<samp>(261b2)</samp>](https://github.com/alchemy-run/distilled/commit/261b24efa)
- **jira**:
  - Add the Jira Cloud SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1495 [<samp>(88d53)</samp>](https://github.com/alchemy-run/distilled/commit/88d5361c2)
- **mercury**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1729 [<samp>(d3bac)</samp>](https://github.com/alchemy-run/distilled/commit/d3bac2cf2)
- **meta-business**:
  - Add the Meta Business SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1858 [<samp>(14b53)</samp>](https://github.com/alchemy-run/distilled/commit/14b53c752)
- **microsoft-graph**:
  - Add the Microsoft Graph SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1208 [<samp>(a7393)</samp>](https://github.com/alchemy-run/distilled/commit/a7393a153)
- **modal**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1620 [<samp>(31890)</samp>](https://github.com/alchemy-run/distilled/commit/3189058ce)
- **mollie**:
  - Add the Mollie SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1367 [<samp>(efb72)</samp>](https://github.com/alchemy-run/distilled/commit/efb729f6a)
- **mux**:
  - OSS-18 add the Mux SDK &nbsp;-&nbsp; by **Kelly Kampen**, **Claude Opus 5.5** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1330 [<samp>(bea20)</samp>](https://github.com/alchemy-run/distilled/commit/bea20637c)
- **namespacelabs**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1614 [<samp>(860f9)</samp>](https://github.com/alchemy-run/distilled/commit/860f92a67)
- **opensearch**:
  - Add the OpenSearch SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1221 [<samp>(d5e50)</samp>](https://github.com/alchemy-run/distilled/commit/d5e500ed6)
- **planetscale**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1755 [<samp>(523cd)</samp>](https://github.com/alchemy-run/distilled/commit/523cdada7)
- **polar**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1826 [<samp>(1f9cf)</samp>](https://github.com/alchemy-run/distilled/commit/1f9cffd29)
- **polymarket**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1671 [<samp>(b845c)</samp>](https://github.com/alchemy-run/distilled/commit/b845c9684)
- **posthog**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1772 [<samp>(fb698)</samp>](https://github.com/alchemy-run/distilled/commit/fb6988fec)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1830 [<samp>(d0bb1)</samp>](https://github.com/alchemy-run/distilled/commit/d0bb1ec46)
- **prisma**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1724 [<samp>(3c98c)</samp>](https://github.com/alchemy-run/distilled/commit/3c98ce08b)
- **railway**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1759 [<samp>(2fbc6)</samp>](https://github.com/alchemy-run/distilled/commit/2fbc64814)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1793 [<samp>(77bee)</samp>](https://github.com/alchemy-run/distilled/commit/77bee5b80)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1842 [<samp>(2c0c9)</samp>](https://github.com/alchemy-run/distilled/commit/2c0c92736)
- **remote**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1827 [<samp>(91fd3)</samp>](https://github.com/alchemy-run/distilled/commit/91fd3eb6a)
- **resend**:
  - Fetch the spec from resend/resend-openapi &nbsp;-&nbsp; by **Michael K** and **mattespapier** in https://github.com/alchemy-run/distilled/issues/1210 [<samp>(3424f)</samp>](https://github.com/alchemy-run/distilled/commit/3424f98af)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1738 [<samp>(3b200)</samp>](https://github.com/alchemy-run/distilled/commit/3b20076c8)
- **revenuecat**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1725 [<samp>(0e85d)</samp>](https://github.com/alchemy-run/distilled/commit/0e85d6bda)
- **s2**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1723 [<samp>(dbda7)</samp>](https://github.com/alchemy-run/distilled/commit/dbda758d7)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1779 [<samp>(e9f07)</samp>](https://github.com/alchemy-run/distilled/commit/e9f07f70f)
- **s3**:
  - Presign any operation's request from its typed input &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1110 [<samp>(276e7)</samp>](https://github.com/alchemy-run/distilled/commit/276e73a55)
  - Presign POST policies for browser form uploads &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1111 [<samp>(3e9a5)</samp>](https://github.com/alchemy-run/distilled/commit/3e9a5a4dd)
  - Add upload, a multipart upload with bounded memory &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1391 [<samp>(0b24c)</samp>](https://github.com/alchemy-run/distilled/commit/0b24c70fb)
- **s3,aws**:
  - Gzip request bodies of @requestCompression operations &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1288 [<samp>(ff347)</samp>](https://github.com/alchemy-run/distilled/commit/ff3476ebf)
- **scaleway**:
  - Add the Scaleway SDK &nbsp;-&nbsp; by **Minoo7**, **Claude Opus 5.5** and **Michael K** in https://github.com/alchemy-run/distilled/issues/872 [<samp>(4e8ae)</samp>](https://github.com/alchemy-run/distilled/commit/4e8ae1754)
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1647 [<samp>(bc600)</samp>](https://github.com/alchemy-run/distilled/commit/bc600fefc)
- **specs**:
  - Spec mirrors file their own issues &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1569 [<samp>(61f10)</samp>](https://github.com/alchemy-run/distilled/commit/61f107391)
  - Mirror the Google Business Profile v4 discovery document &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1853 [<samp>(fc62e)</samp>](https://github.com/alchemy-run/distilled/commit/fc62e1595)
- **sproutboat**:
  - Add the Sproutboat SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1449 [<samp>(d0c3b)</samp>](https://github.com/alchemy-run/distilled/commit/d0c3bb413)
- **stackit**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1612 [<samp>(07ae9)</samp>](https://github.com/alchemy-run/distilled/commit/07ae92b08)
- **stacks**:
  - Mirror the SES event schemas from the EventBridge registry &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1165 [<samp>(e9472)</samp>](https://github.com/alchemy-run/distilled/commit/e94723f08)
- **starburst-galaxy**:
  - Add the Starburst Galaxy SDK &nbsp;-&nbsp; by **digicoder** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1167 [<samp>(7f4da)</samp>](https://github.com/alchemy-run/distilled/commit/7f4da5113)
- **telegram**:
  - Add the Telegram Bot API SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1803 [<samp>(080cd)</samp>](https://github.com/alchemy-run/distilled/commit/080cd7fd0)
- **tinybird**:
  - Add the Tinybird SDK &nbsp;-&nbsp; by **Kelly Kampen** and **Claude Opus 5.5** in https://github.com/alchemy-run/distilled/issues/1339 [<samp>(d2885)</samp>](https://github.com/alchemy-run/distilled/commit/d28858e64)
- **twitch**:
  - Add the Twitch SDK &nbsp;-&nbsp; by **Dillon Mulroy** in https://github.com/alchemy-run/distilled/issues/1341 [<samp>(3494e)</samp>](https://github.com/alchemy-run/distilled/commit/3494e26ba)
- **unifi**:
  - Add the UniFi SDK &nbsp;-&nbsp; by **Dan Hoban** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1388 [<samp>(5b128)</samp>](https://github.com/alchemy-run/distilled/commit/5b1281ec2)
  - Take the console per call &nbsp;-&nbsp; by **Dan Hoban** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1466 [<samp>(583a5)</samp>](https://github.com/alchemy-run/distilled/commit/583a57f4c)
  - Generate the cloud connector passthrough &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1468 [<samp>(64541)</samp>](https://github.com/alchemy-run/distilled/commit/64541e6e1)
  - Generate the camera snapshot and floor-plan image downloads &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1474 [<samp>(b405f)</samp>](https://github.com/alchemy-run/distilled/commit/b405f76a5)
- **unkey**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1771 [<samp>(a23de)</samp>](https://github.com/alchemy-run/distilled/commit/a23de076b)
- **vanta**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1598 [<samp>(113b6)</samp>](https://github.com/alchemy-run/distilled/commit/113b62dd1)
- **vercel**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1718 [<samp>(ec676)</samp>](https://github.com/alchemy-run/distilled/commit/ec6760a24)
- **whatsapp**:
  - Add the WhatsApp Business Platform SDK &nbsp;-&nbsp; by **Julian Archila**, **Claude Opus 5.5** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1343 [<samp>(18e66)</samp>](https://github.com/alchemy-run/distilled/commit/18e661275)
- **whop**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1797 [<samp>(82f43)</samp>](https://github.com/alchemy-run/distilled/commit/82f43ffc5)
- **workos**:
  - Update to the latest spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1665 [<samp>(6ead0)</samp>](https://github.com/alchemy-run/distilled/commit/6ead08c21)
- **x**:
  - Add the X API v2 SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1856 [<samp>(5a3bd)</samp>](https://github.com/alchemy-run/distilled/commit/5a3bd33b3)
- **yandex-cloud**:
  - Add the Yandex Cloud SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1861 [<samp>(f6a6d)</samp>](https://github.com/alchemy-run/distilled/commit/f6a6d4ca5)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- Check URL host labels with one core helper &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1427 [<samp>(fedf0)</samp>](https://github.com/alchemy-run/distilled/commit/fedf091a8)
- Check host names from credentials config &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1460 [<samp>(ca1f9)</samp>](https://github.com/alchemy-run/distilled/commit/ca1f96686)
- Keep a __proto__ key in a response as an own key &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1419 [<samp>(8b8fa)</samp>](https://github.com/alchemy-run/distilled/commit/8b8fa7e84)
- Typed errors and schema fixes from release prep &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1799 [<samp>(113aa)</samp>](https://github.com/alchemy-run/distilled/commit/113aab5a0)
- **anthropic**:
  - Send skill and plugin files as `files[]` parts &nbsp;-&nbsp; by **digicoder** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1219 [<samp>(a8291)</samp>](https://github.com/alchemy-run/distilled/commit/a8291d880)
- **archil**:
  - Let a process socket's open be interrupted &nbsp;-&nbsp; by **Dallen Pyrah** in https://github.com/alchemy-run/distilled/issues/1207 [<samp>(dedc6)</samp>](https://github.com/alchemy-run/distilled/commit/dedc6ddb0)
- **aws**:
  - Send "{}" for an unset structure payload in restJson1 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1279 [<samp>(678c5)</samp>](https://github.com/alchemy-run/distilled/commit/678c52ed8)
  - Honour @jsonName only in restJson1, union members included &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1284 [<samp>(b47d9)</samp>](https://github.com/alchemy-run/distilled/commit/b47d96948)
  - Send x-amzn-query-mode for @awsQueryCompatible services &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1286 [<samp>(dff5d)</samp>](https://github.com/alchemy-run/distilled/commit/dff5d10fd)
  - Send Content-MD5 for @httpChecksumRequired operations &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1287 [<samp>(4b8c9)</samp>](https://github.com/alchemy-run/distilled/commit/4b8c9ea08)
  - Keep a cached Cognito identity id unless Cognito rejects it &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1304 [<samp>(a0583)</samp>](https://github.com/alchemy-run/distilled/commit/a0583ee94)
  - Skip services with no supported protocol in convert &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1387 [<samp>(b05e3)</samp>](https://github.com/alchemy-run/distilled/commit/b05e3dda8)
  - Validate the region before building the endpoint &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1406 [<samp>(617c4)</samp>](https://github.com/alchemy-run/distilled/commit/617c4c50c)
  - Write SSO and login cache files with mode 600 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1409 [<samp>(c5fad)</samp>](https://github.com/alchemy-run/distilled/commit/c5fada963)
  - Emit model strings in the generator with JSON.stringify &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1417 [<samp>(ec769)</samp>](https://github.com/alchemy-run/distilled/commit/ec7692290)
  - Keep AWS_CONTAINER_CREDENTIALS_RELATIVE_URI on the ECS host &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1412 [<samp>(421a5)</samp>](https://github.com/alchemy-run/distilled/commit/421a5b0d3)
  - Encode the account and role in the SSO portal query &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1469 [<samp>(d86aa)</samp>](https://github.com/alchemy-run/distilled/commit/d86aa174f)
  - Keep B2BI stable; its model marks the GA service smithy.api#unstable &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1515 [<samp>(56733)</samp>](https://github.com/alchemy-run/distilled/commit/567331ad6)
- **aws,cloudflare,mongodb-atlas,onepassword**:
  - Share one credential refresh between concurrent calls &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1374 [<samp>(6f16e)</samp>](https://github.com/alchemy-run/distilled/commit/6f16e4546)
- **aws,s3**:
  - Send label, query and header timestamps in their Smithy formats &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1275 [<samp>(a9bfe)</samp>](https://github.com/alchemy-run/distilled/commit/a9bfe2580)
  - Send no Content-Type without a body, and honour a payload's @mediaType &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1276 [<samp>(e311f)</samp>](https://github.com/alchemy-run/distilled/commit/e311f202b)
  - Send a non-streaming blob payload as raw bytes &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1277 [<samp>(a0b31)</samp>](https://github.com/alchemy-run/distilled/commit/a0b3158c1)
- **azure**:
  - ARM spec corrections (patches only) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1401 [<samp>(48e0c)</samp>](https://github.com/alchemy-run/distilled/commit/48e0c71f1)
  - Data-plane spec shape corrections (patches only) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1397 [<samp>(f58e4)</samp>](https://github.com/alchemy-run/distilled/commit/f58e4bc7e)
  - Data-plane token audiences (patches only) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1398 [<samp>(1f23e)</samp>](https://github.com/alchemy-run/distilled/commit/1f23eb5b7)
  - Typed errors (patches only) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1399 [<samp>(37e3c)</samp>](https://github.com/alchemy-run/distilled/commit/37e3c9e70)
  - Mark data-plane secrets sensitive (patches only) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1400 [<samp>(51e33)</samp>](https://github.com/alchemy-run/distilled/commit/51e331ea6)
- **azure,fly-io,gcp,unifi,iceberg**:
  - Check path values from credentials &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1428 [<samp>(f93c7)</samp>](https://github.com/alchemy-run/distilled/commit/f93c7674c)
- **azure,microsoft-graph,whatsapp**:
  - Check path values from credentials &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1456 [<samp>(b448c)</samp>](https://github.com/alchemy-run/distilled/commit/b448cfe42)
- **clerk**:
  - Type form_identifier_exists on enterprise connections, add oauth_config.redirect_uri &nbsp;-&nbsp; by **Makisuo** in https://github.com/alchemy-run/distilled/issues/1346 [<samp>(c0e4e)</samp>](https://github.com/alchemy-run/distilled/commit/c0e4ee6c5)
- **clickhouse-cloud**:
  - Creates always return the new object's id &nbsp;-&nbsp; by **digicoder** in https://github.com/alchemy-run/distilled/issues/1204 [<samp>(2e527)</samp>](https://github.com/alchemy-run/distilled/commit/2e527e610)
  - Redact the MongoDB ClickPipe connection URI &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1638 [<samp>(5131b)</samp>](https://github.com/alchemy-run/distilled/commit/5131b60c4)
- **cloudflare**:
  - Verify an R2 API token at the endpoint for its kind &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1311 [<samp>(8e5e8)</samp>](https://github.com/alchemy-run/distilled/commit/8e5e8bd70)
  - Preserve Worker upload version receipts &nbsp;-&nbsp; by **Sergey Passichenko** in https://github.com/alchemy-run/distilled/issues/1354 [<samp>(af30e)</samp>](https://github.com/alchemy-run/distilled/commit/af30e38ca)
  - Decode Spectrum origin_worker_* fields &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1356 [<samp>(294d1)</samp>](https://github.com/alchemy-run/distilled/commit/294d116ba)
- **coinbase**:
  - Decide success from the HTTP status &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1405 [<samp>(86846)</samp>](https://github.com/alchemy-run/distilled/commit/868466688)
- **core**:
  - Schema-lite Record with an optional value accepts undefined &nbsp;-&nbsp; by **Dallen Pyrah** in https://github.com/alchemy-run/distilled/issues/1206 [<samp>(92c76)</samp>](https://github.com/alchemy-run/distilled/commit/92c76c973)
  - Fill a matched error's declared fields from the response body &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1241 [<samp>(30124)</samp>](https://github.com/alchemy-run/distilled/commit/30124ccaf)
  - Send each file of a multipart list under the member's wire name &nbsp;-&nbsp; by **digicoder** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1218 [<samp>(20cfe)</samp>](https://github.com/alchemy-run/distilled/commit/20cfe1d42)
  - Stop token pagination when the token repeats &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1376 [<samp>(fc633)</samp>](https://github.com/alchemy-run/distilled/commit/fc633d390)
  - Refuse a path label with a lone UTF-16 surrogate with InvalidInput &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1389 [<samp>(870ca)</samp>](https://github.com/alchemy-run/distilled/commit/870caa678)
  - Backpressure in the Node HTTP/2 gRPC transport &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1392 [<samp>(0a815)</samp>](https://github.com/alchemy-run/distilled/commit/0a815ed52)
  - End gRPC calls on an HTTP/2 stream reset with its gRPC status &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1394 [<samp>(2ff5d)</samp>](https://github.com/alchemy-run/distilled/commit/2ff5d01f0)
  - No parameter properties, so Node can run the AWS generator again &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1463 [<samp>(9254a)</samp>](https://github.com/alchemy-run/distilled/commit/9254a50fc)
  - Drop credentials when a redirect goes to another origin &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1632 [<samp>(8a0ca)</samp>](https://github.com/alchemy-run/distilled/commit/8a0ca286e)
  - Fail a call with SdkError when something under it throws &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1642 [<samp>(7d404)</samp>](https://github.com/alchemy-run/distilled/commit/7d4041773)
  - Put .pages() and .items() under the defect boundary &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1677 [<samp>(952f9)</samp>](https://github.com/alchemy-run/distilled/commit/952f941e1)
- **core,s3**:
  - Fail with InvalidInput for an input that cannot be sent &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1674 [<samp>(57535)</samp>](https://github.com/alchemy-run/distilled/commit/57535c72c)
- **dev**:
  - Let GraphQL inputs be sensitive and accept Redacted values &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1482 [<samp>(f93e2)</samp>](https://github.com/alchemy-run/distilled/commit/f93e2d0db)
- **digitalocean,prisma**:
  - Log a temporary S3 key that could not be deleted &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1302 [<samp>(ab124)</samp>](https://github.com/alchemy-run/distilled/commit/ab124f5c6)
- **e2b**:
  - Cap the size of an envd stream envelope &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1414 [<samp>(211c0)</samp>](https://github.com/alchemy-run/distilled/commit/211c03571)
- **fly-io**:
  - Type the insufficient-host-resources error on machinesCreate &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1355 [<samp>(9465b)</samp>](https://github.com/alchemy-run/distilled/commit/9465bdca9)
  - Cache the Sprites bearer per Credentials layer value &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1424 [<samp>(2126d)</samp>](https://github.com/alchemy-run/distilled/commit/2126d67d4)
- **gcp**:
  - Add two Settings flags Cloud SQL Admin returns &nbsp;-&nbsp; by **Dallen Pyrah** in https://github.com/alchemy-run/distilled/issues/1205 [<samp>(e5dcb)</samp>](https://github.com/alchemy-run/distilled/commit/e5dcbee7d)
- **github**:
  - Fail with GithubAppAuthError on a private key that is not base64 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1629 [<samp>(94c72)</samp>](https://github.com/alchemy-run/distilled/commit/94c720d71)
- **github,azure,customerio**:
  - Mark documented empty path labels optional &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1441 [<samp>(7f938)</samp>](https://github.com/alchemy-run/distilled/commit/7f938bc5d)
- **questrade**:
  - Send the refresh token in a POST body and check api_server &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1682 [<samp>(fabe4)</samp>](https://github.com/alchemy-run/distilled/commit/fabe4e9f1)
- **railway**:
  - Type the environment-create throttle as RailwayRateLimited &nbsp;-&nbsp; by **Matej** in https://github.com/alchemy-run/distilled/issues/1173 [<samp>(46615)</samp>](https://github.com/alchemy-run/distilled/commit/466154fe8)
  - Accept Redacted variable values in variable, service and sandbox inputs &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1639 [<samp>(bad0c)</samp>](https://github.com/alchemy-run/distilled/commit/bad0ce98f)
- **release**:
  - Publish under an explicit dist-tag; install the tarballs before publishing &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1246 [<samp>(d21cb)</samp>](https://github.com/alchemy-run/distilled/commit/d21cba559)
- **s2**:
  - Validate the basin as a DNS label &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1411 [<samp>(019bb)</samp>](https://github.com/alchemy-run/distilled/commit/019bb6e74)
- **s3**:
  - Keep Content-Length on streamed request bodies &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1193 [<samp>(e8c71)</samp>](https://github.com/alchemy-run/distilled/commit/e8c713abf)
  - Read restXml output members bound to @httpQuery from the body &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1273 [<samp>(6a45e)</samp>](https://github.com/alchemy-run/distilled/commit/6a45eb87a)
  - Let a named @httpQuery member win over @httpQueryParams &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1280 [<samp>(1ab93)</samp>](https://github.com/alchemy-run/distilled/commit/1ab93a237)
  - Decode @httpPrefixHeaders with an empty prefix in restXml &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1281 [<samp>(b892c)</samp>](https://github.com/alchemy-run/distilled/commit/b892cb2ff)
  - Bound the HTML error page parser &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1416 [<samp>(355ee)</samp>](https://github.com/alchemy-run/distilled/commit/355ee6549)
  - Cap the size of an event stream message &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1418 [<samp>(1690b)</samp>](https://github.com/alchemy-run/distilled/commit/1690ba527)
- **s3,aws**:
  - Encode and decode XML maps &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1268 [<samp>(2ebeb)</samp>](https://github.com/alchemy-run/distilled/commit/2ebebfbb8)
  - Wrap each XML list item in its own element &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1269 [<samp>(22337)</samp>](https://github.com/alchemy-run/distilled/commit/22337b0ac)
  - Encode and decode XML unions &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1270 [<samp>(21d6d)</samp>](https://github.com/alchemy-run/distilled/commit/21d6d9d38)
  - Write XML namespaces and the input's @xmlName &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1271 [<samp>(01944)</samp>](https://github.com/alchemy-run/distilled/commit/019444cca)
  - Join list headers with ", " and split them on decode &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1274 [<samp>(db627)</samp>](https://github.com/alchemy-run/distilled/commit/db6272a3c)
  - Send NaN and Infinity as strings and decode them as numbers &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1283 [<samp>(22b60)</samp>](https://github.com/alchemy-run/distilled/commit/22b60a3ca)
- **s3,aws,core**:
  - Reuse the generated idempotency token on every retry &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1377 [<samp>(49904)</samp>](https://github.com/alchemy-run/distilled/commit/49904937f)
- **specs**:
  - Accept Coolify's renamed docs index in the mirror fetch &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1499 [<samp>(530a9)</samp>](https://github.com/alchemy-run/distilled/commit/530a9ae98)
  - Fetch the turbopuffer spec from the main branch &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1563 [<samp>(9c293)</samp>](https://github.com/alchemy-run/distilled/commit/9c293c97a)
  - Fetch the ovh docs from their new docs.ovhcloud.com paths &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1564 [<samp>(6d1a1)</samp>](https://github.com/alchemy-run/distilled/commit/6d1a122ac)
  - Fetch the whatsapp spec with a blobless git clone &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1565 [<samp>(31cf4)</samp>](https://github.com/alchemy-run/distilled/commit/31cf4f634)
  - Cover the spacetimedb environment routes in the fetch script &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1566 [<samp>(8a86f)</samp>](https://github.com/alchemy-run/distilled/commit/8a86f981e)
  - Fetch the unkey spec from api.unkey.com &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1567 [<samp>(15b05)</samp>](https://github.com/alchemy-run/distilled/commit/15b058ec8)
  - Fetch the whop spec from api.whop.com &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1568 [<samp>(32420)</samp>](https://github.com/alchemy-run/distilled/commit/324207d31)
  - Fetch the zerossl spec with git over HTTPS &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1618 [<samp>(1780a)</samp>](https://github.com/alchemy-run/distilled/commit/1780ad2a7)
- **stacks**:
  - Give spec-mirror-aws's event-schema fetch a region &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1212 [<samp>(4c31b)</samp>](https://github.com/alchemy-run/distilled/commit/4c31bb8cb)
  - Let spec-mirror-aws list aws.events schemas &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1213 [<samp>(5c1ac)</samp>](https://github.com/alchemy-run/distilled/commit/5c1ac5af0)
  - Retry scaffold sync calls GitHub rate-limits &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1572 [<samp>(e3c5b)</samp>](https://github.com/alchemy-run/distilled/commit/e3c5b9a8e)
  - Keep a file name with backticks inside its code span in spec-mirror issues &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1573 [<samp>(83412)</samp>](https://github.com/alchemy-run/distilled/commit/8341279b8)
- **starburst-galaxy**:
  - Keep hand-written sources Latin-1 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1179 [<samp>(84940)</samp>](https://github.com/alchemy-run/distilled/commit/84940f699)
- **stripe**:
  - Take an idempotencyKey on every POST and v2 DELETE &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1189 [<samp>(d23b4)</samp>](https://github.com/alchemy-run/distilled/commit/d23b4b4d4)
- **unifi**:
  - Remove patched operations by shape id and guard whole-traits adds &nbsp;-&nbsp; by **Dan Hoban** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1465 [<samp>(a0d96)</samp>](https://github.com/alchemy-run/distilled/commit/a0d968cd2)
- **website**:
  - Time out a stuck Chrome card render and the deploy job &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1491 [<samp>(3875e)</samp>](https://github.com/alchemy-run/distilled/commit/3875ecc2f)
  - Count unstable-services operations in patch stats &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1525 [<samp>(40c33)</samp>](https://github.com/alchemy-run/distilled/commit/40c33ec2c)

### &nbsp;&nbsp;&nbsp;🏎 Performance

- **core**:
  - Read each schema node's key mapping once in mapKeys &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1368 [<samp>(d5dee)</samp>](https://github.com/alchemy-run/distilled/commit/d5dee7bd4)
  - Skip values with no sensitive member when wrapping secrets &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1370 [<samp>(aa3db)</samp>](https://github.com/alchemy-run/distilled/commit/aa3db4f91)
  - Return a decoded body as is when its schema renames no key &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1369 [<samp>(c19f3)</samp>](https://github.com/alchemy-run/distilled/commit/c19f34141)
- **s3,aws**:
  - Pick a Smithy union's member by its one set key &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1364 [<samp>(02279)</samp>](https://github.com/alchemy-run/distilled/commit/022799cb3)
  - Decode base64 blobs with a plain loop &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1366 [<samp>(79364)</samp>](https://github.com/alchemy-run/distilled/commit/79364834e)
  - Read each structure's XML members once when serializing restXml &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1371 [<samp>(6a790)</samp>](https://github.com/alchemy-run/distilled/commit/6a790a9c1)
  - Decode with a decoder built once per schema node &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1440 [<samp>(11b21)</samp>](https://github.com/alchemy-run/distilled/commit/11b21240f)
  - Encode with an encoder built once per schema node &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1505 [<samp>(c882f)</samp>](https://github.com/alchemy-run/distilled/commit/c882f741f)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.20...HEAD)

---

## v1.0.0-rc.20

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- **aws**:
  - Type ec2 dry-run, instance state, hibernation and capacity errors &nbsp;-&nbsp; by **Rohan Godha** in https://github.com/alchemy-run/distilled/issues/1107 [<samp>(03ae1)</samp>](https://github.com/alchemy-run/distilled/commit/03ae11c12)
- **boat-dev**:
  - Type save_in_progress on saved-snapshot writes &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1149 [<samp>(db5bb)</samp>](https://github.com/alchemy-run/distilled/commit/db5bbf89c)
- **cloudflare**:
  - Generate containers from the API reference &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1109 [<samp>(342fa)</samp>](https://github.com/alchemy-run/distilled/commit/342fa999e)
  - Type ContainerApplicationNotFound on the container instance and version lists &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1157 [<samp>(8f5b4)</samp>](https://github.com/alchemy-run/distilled/commit/8f5b49d95)
- **core**:
  - Carry the HTTP status on every unknown error &nbsp;-&nbsp; by **Michael K (Pear)** and **Rohan Godha** in https://github.com/alchemy-run/distilled/issues/1151 [<samp>(e2c34)</samp>](https://github.com/alchemy-run/distilled/commit/e2c34f4ad)
- **fly-io**:
  - Type Tigris's recently-deleted-name error on createAddOn &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1142 [<samp>(88e9b)</samp>](https://github.com/alchemy-run/distilled/commit/88e9b65aa)
- **gcp,google-workspace**:
  - Unknown errors use the core fields &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1156 [<samp>(183e6)</samp>](https://github.com/alchemy-run/distilled/commit/183e60d84)

### &nbsp;&nbsp;&nbsp;🚀 Features

- **namespacelabs**:
  - Add the Namespace SDK &nbsp;-&nbsp; by **Patt O'Brien** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1134 [<samp>(69063)</samp>](https://github.com/alchemy-run/distilled/commit/690636bf8)
- **proxmox**:
  - Add the Proxmox VE SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1137 [<samp>(3a447)</samp>](https://github.com/alchemy-run/distilled/commit/3a447112f)
- **technitium**:
  - Add the Technitium DNS Server SDK &nbsp;-&nbsp; by **Kevin** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1026 [<samp>(8f674)</samp>](https://github.com/alchemy-run/distilled/commit/8f6742c50)
  - Mirror the latest Technitium release; add its logo &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1162 [<samp>(f9cc9)</samp>](https://github.com/alchemy-run/distilled/commit/f9cc932cd)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **dev**: Proto parser attaches trailing comments to the right field &nbsp;-&nbsp; by **Patt O'Brien** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1132 [<samp>(22173)</samp>](https://github.com/alchemy-run/distilled/commit/22173ebfb)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.19...HEAD)

---

## v1.0.0-rc.19

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- No implicit defects in shipped SDK code, enforced by oxlint &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1102 [<samp>(0042c)</samp>](https://github.com/alchemy-run/distilled/commit/0042c8484)
- Regenerate every SDK from the latest spec mirrors &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1106 [<samp>(c52e5)</samp>](https://github.com/alchemy-run/distilled/commit/c52e552fb)
- Typed errors and schema fixes from release prep &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1099 [<samp>(ae7c1)</samp>](https://github.com/alchemy-run/distilled/commit/ae7c11528)
- **archil**:
  - One error tag per Archil error code &nbsp;-&nbsp; by **Dallen Pyrah** and **sam** in https://github.com/alchemy-run/distilled/issues/1091 [<samp>(2f289)</samp>](https://github.com/alchemy-run/distilled/commit/2f289cfde)
  - Drop ApiTokenCreationForbidden; a 401 is Unauthorized &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1131 [<samp>(72203)</samp>](https://github.com/alchemy-run/distilled/commit/72203ddf7)
- **boat-dev**:
  - Agent sign-in, the 2026-11-06 spec, and typed errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1092 [<samp>(b5ab6)</samp>](https://github.com/alchemy-run/distilled/commit/b5ab6ac53)
- **cloudflare**:
  - R2 jurisdiction as a layer, like AWS's region &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1047 [<samp>(9497c)</samp>](https://github.com/alchemy-run/distilled/commit/9497cce8c)
- **core**:
  - One debug log for every SDK, through TelemetryDebug &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1046 [<samp>(e916c)</samp>](https://github.com/alchemy-run/distilled/commit/e916ca8a5)
  - Fail with SdkError instead of dying &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1100 [<samp>(e54ca)</samp>](https://github.com/alchemy-run/distilled/commit/e54ca7b79)
- **fly-io**:
  - Mark app secret values sensitive &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1135 [<samp>(37705)</samp>](https://github.com/alchemy-run/distilled/commit/377059d8c)
- **github**:
  - GitHub App auth, OAuth code exchange and honest error types &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1079 [<samp>(0b78c)</samp>](https://github.com/alchemy-run/distilled/commit/0b78c7af3)
- **prisma**:
  - Allow Credentials without an API token &nbsp;-&nbsp; by **Will Madden** in https://github.com/alchemy-run/distilled/issues/1076 [<samp>(ed46c)</samp>](https://github.com/alchemy-run/distilled/commit/ed46c6c8d)

### &nbsp;&nbsp;&nbsp;🚀 Features

- Standalone @distilled.cloud/s3 client as the base of @distilled.cloud/aws, with a Cloudflare R2 layer &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1045 [<samp>(7eb11)</samp>](https://github.com/alchemy-run/distilled/commit/7eb11ab88)
- **anthropic**:
  - Add the Claude Platform (Anthropic) SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1118 [<samp>(d2849)</samp>](https://github.com/alchemy-run/distilled/commit/d2849419c)
- **archil**:
  - Full API coverage, objects data plane and sandbox processes &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1035 [<samp>(284c8)</samp>](https://github.com/alchemy-run/distilled/commit/284c871e0)
- **aws**:
  - **ecs**: Nitro Sandbox trusted execution and Managed Instances enclaves &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1121 [<samp>(55eb5)</samp>](https://github.com/alchemy-run/distilled/commit/55eb5c827)
- **aws,cloudflare**:
  - Take the region per call as well as from a layer &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1063 [<samp>(ad5d3)</samp>](https://github.com/alchemy-run/distilled/commit/ad5d31bed)
- **boat-dev**:
  - Default org in credentials, sent as X-Boat-Org &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1112 [<samp>(6b9c8)</samp>](https://github.com/alchemy-run/distilled/commit/6b9c836d1)
- **cloudflare**:
  - List a container application's instances and Durable Objects &nbsp;-&nbsp; by **Dallen Pyrah** and **sam** in https://github.com/alchemy-run/distilled/issues/1096 [<samp>(63b5c)</samp>](https://github.com/alchemy-run/distilled/commit/63b5c7a2a)
  - **workers**: Preview observability and updatePreview &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1130 [<samp>(e4f05)</samp>](https://github.com/alchemy-run/distilled/commit/e4f052899)
- **coinflow**:
  - Add the Coinflow SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1125 [<samp>(83f19)</samp>](https://github.com/alchemy-run/distilled/commit/83f19a067)
- **convex**:
  - Add the Convex SDK &nbsp;-&nbsp; by **Christian Stamati** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1030 [<samp>(b8ab1)</samp>](https://github.com/alchemy-run/distilled/commit/b8ab1c232)
- **core**:
  - Native gRPC — streaming operations, transport layers, proto3 presence, keyset pagination &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1067 [<samp>(70f72)</samp>](https://github.com/alchemy-run/distilled/commit/70f72d201)
  - GRPC over HTTP/2 on cloudflare:sockets &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1124 [<samp>(0d7c2)</samp>](https://github.com/alchemy-run/distilled/commit/0d7c21a5f)
- **daytona**:
  - Typed errors, pagination and the 2026-10-27 spec &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1034 [<samp>(a160d)</samp>](https://github.com/alchemy-run/distilled/commit/a160ded1b)
- **dokploy**:
  - Add the Dokploy SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1117 [<samp>(04aa4)</samp>](https://github.com/alchemy-run/distilled/commit/04aa4f10d)
- **e2b**:
  - Add the E2B SDK &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1032 [<samp>(08100)</samp>](https://github.com/alchemy-run/distilled/commit/081009b8f)
- **entire**:
  - Add the Entire SDK &nbsp;-&nbsp; by **sam** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/986 [<samp>(33976)</samp>](https://github.com/alchemy-run/distilled/commit/33976e2a3)
- **exa**:
  - Add the Exa SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1115 [<samp>(83f08)</samp>](https://github.com/alchemy-run/distilled/commit/83f081982)
- **linear**:
  - Add the Linear SDK &nbsp;-&nbsp; by **Patt O'Brien** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/698 [<samp>(4d3f4)</samp>](https://github.com/alchemy-run/distilled/commit/4d3f41e59)
- **mailchimp**:
  - Add the Mailchimp Marketing SDK &nbsp;-&nbsp; by **Jordan**, **Claude Opus 5.5** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/652 [<samp>(d2b16)</samp>](https://github.com/alchemy-run/distilled/commit/d2b16d9ea)
  - Add the Transactional API &nbsp;-&nbsp; by **Jordan**, **Claude Opus 5.5** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/653 [<samp>(f2dcd)</samp>](https://github.com/alchemy-run/distilled/commit/f2dcdf5b3)
- **modal**:
  - Speak binary gRPC and collect server streams &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1033 [<samp>(0b07e)</samp>](https://github.com/alchemy-run/distilled/commit/0b07e4d1f)
  - Call as the container over its API socket &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1081 [<samp>(14327)</samp>](https://github.com/alchemy-run/distilled/commit/14327c668)
- **netbird**:
  - Add the NetBird SDK &nbsp;-&nbsp; by **Kevin** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1024 [<samp>(287b7)</samp>](https://github.com/alchemy-run/distilled/commit/287b7e000)
- **npm**:
  - Add the npm registry SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1114 [<samp>(8def0)</samp>](https://github.com/alchemy-run/distilled/commit/8def01463)
- **polymarket**:
  - Add the Polymarket SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1116 [<samp>(405d9)</samp>](https://github.com/alchemy-run/distilled/commit/405d96342)
- **prisma**:
  - Management.layerS3 for Prisma buckets over @distilled.cloud/s3 &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1060 [<samp>(49fb0)</samp>](https://github.com/alchemy-run/distilled/commit/49fb00b86)
- **questrade**:
  - Add the Questrade SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1136 [<samp>(7042d)</samp>](https://github.com/alchemy-run/distilled/commit/7042d14a1)
- **revenuecat**:
  - Add the RevenueCat SDK &nbsp;-&nbsp; by **Jordan**, **Claude Opus 5.5** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1027 [<samp>(f1f2e)</samp>](https://github.com/alchemy-run/distilled/commit/f1f2e476e)
- **rivet**:
  - Add the Rivet engine SDK &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1020 [<samp>(b2b4b)</samp>](https://github.com/alchemy-run/distilled/commit/b2b4b25e5)
- **steel**:
  - Add the Steel SDK &nbsp;-&nbsp; by **Matej** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1126 [<samp>(244f9)</samp>](https://github.com/alchemy-run/distilled/commit/244f9d343)
- **tailscale**:
  - Add the Tailscale SDK &nbsp;-&nbsp; by **mattespapier** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/956 [<samp>(803c6)</samp>](https://github.com/alchemy-run/distilled/commit/803c62ad6)
- **telemetry**:
  - Bedrock ConverseStream usage and finish reason from stream events &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1017 [<samp>(2a651)</samp>](https://github.com/alchemy-run/distilled/commit/2a651b24c)
- **tencentcloud**:
  - Add the Tencent Cloud SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1119 [<samp>(8177f)</samp>](https://github.com/alchemy-run/distilled/commit/8177f5b51)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- One sensitive-value rule in core; debug logs and AWS encode errors redact secrets &nbsp;-&nbsp; by **Michael K (Pear)**, **TBIQ** and **sam** in https://github.com/alchemy-run/distilled/issues/1044 [<samp>(02949)</samp>](https://github.com/alchemy-run/distilled/commit/0294998ff)
- **archil**:
  - Type createBranch's conflict as Conflict &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1093 [<samp>(f6670)</samp>](https://github.com/alchemy-run/distilled/commit/f66704809)
  - CreateDisk and createApiToken always return their ids &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1094 [<samp>(c8c75)</samp>](https://github.com/alchemy-run/distilled/commit/c8c75d44c)
  - Add activeDataBytes and totalDataBytes to DiskResponse &nbsp;-&nbsp; by **Dallen Pyrah** in https://github.com/alchemy-run/distilled/issues/1090 [<samp>(86162)</samp>](https://github.com/alchemy-run/distilled/commit/86162e7e4)
- **aws**:
  - Build SSO, presign and fallback hosts from the partition's DNS suffix &nbsp;-&nbsp; by **gegi ⏾** and **Claude Opus 5.5** in https://github.com/alchemy-run/distilled/issues/1028 [<samp>(eece7)</samp>](https://github.com/alchemy-run/distilled/commit/eece7e4df)
  - Type the deletion-protected delete error on RDS, DocDB, Neptune &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1129 [<samp>(9476a)</samp>](https://github.com/alchemy-run/distilled/commit/9476ab477)
  - **ec2**: Type InvalidAddress.NotFound on describeAddresses &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1068 [<samp>(23518)</samp>](https://github.com/alchemy-run/distilled/commit/235184638)
  - **ecs**: Type ServiceRoleNotAssumable on createService/updateService &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1074 [<samp>(91bff)</samp>](https://github.com/alchemy-run/distilled/commit/91bffa802)
- **aws4signer**:
  - Send each query parameter once from AwsClient.signRequest &nbsp;-&nbsp; by **Michael K (Pear)** and **Will Madden** in https://github.com/alchemy-run/distilled/issues/1103 [<samp>(70d78)</samp>](https://github.com/alchemy-run/distilled/commit/70d781388)
- **axiom**:
  - IngestToDataset posts the edge route with its body as-is &nbsp;-&nbsp; by **Dallen Pyrah** in https://github.com/alchemy-run/distilled/issues/1095 [<samp>(08d6a)</samp>](https://github.com/alchemy-run/distilled/commit/08d6a126c)
- **build**:
  - Bundle-lib bundles a package's workspace dependencies first, even when not named &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1061 [<samp>(76b39)</samp>](https://github.com/alchemy-run/distilled/commit/76b3921dd)
- **cloudflare**:
  - Map loginPageAutoPrompt on passkeys identity providers &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1077 [<samp>(0798e)</samp>](https://github.com/alchemy-run/distilled/commit/0798edd35)
  - Give listPipelines page-mode pagination &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1085 [<samp>(46209)</samp>](https://github.com/alchemy-run/distilled/commit/46209663c)
  - Type preview on Durable Object namespace listings &nbsp;-&nbsp; by **apostoli** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1071 [<samp>(f64ec)</samp>](https://github.com/alchemy-run/distilled/commit/f64ec28eb)
  - **zero_trust**: Type AccessPolicyNotFound on getAccessPolicy &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1057 [<samp>(2332a)</samp>](https://github.com/alchemy-run/distilled/commit/2332a265d)
- **codegen**:
  - Support exact optional property types &nbsp;-&nbsp; by **Edward Bramanti** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1058 [<samp>(7f1f5)</samp>](https://github.com/alchemy-run/distilled/commit/7f1f59bfd)
- **core**:
  - An absent repeated message field decodes as [] &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1075 [<samp>(b3a4b)</samp>](https://github.com/alchemy-run/distilled/commit/b3a4baa35)
- **core,s3**:
  - Fail with InvalidInput when encoding the input throws &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1084 [<samp>(c5d5d)</samp>](https://github.com/alchemy-run/distilled/commit/c5d5d1830)
- **dev**:
  - Refuse to generate a paginated op its strategy can't walk &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1086 [<samp>(6c5dd)</samp>](https://github.com/alchemy-run/distilled/commit/6c5dd66ef)
  - Refuse to emit a streaming op without a streaming protocol &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1087 [<samp>(567bf)</samp>](https://github.com/alchemy-run/distilled/commit/567bf4fad)
  - Refuse generated gRPC and AWS configs the runtime can't call &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1088 [<samp>(d331b)</samp>](https://github.com/alchemy-run/distilled/commit/d331b534c)
- **fly-io**:
  - Type Tigris's missing-bucket error on deleteAddOn &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1051 [<samp>(451a5)</samp>](https://github.com/alchemy-run/distilled/commit/451a56c2d)
- **gcp**:
  - Drop the v1 ragManagedVertexVectorSearch model &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1023 [<samp>(44129)</samp>](https://github.com/alchemy-run/distilled/commit/44129c97a)
- **github**:
  - Re-export InvalidInput from errors &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/1062 [<samp>(1962e)</samp>](https://github.com/alchemy-run/distilled/commit/1962efe4d)
- **hetzner**:
  - Type PrimaryIpLimitExceeded on createServer and createLoadBalancer &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1059 [<samp>(5e41a)</samp>](https://github.com/alchemy-run/distilled/commit/5e41ae70c)
- **revenuecat**:
  - Share the 1.0.0-rc.18 version &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1138 [<samp>(4dc20)</samp>](https://github.com/alchemy-run/distilled/commit/4dc2095ba)
- **s3**:
  - Export the signing errors in PresignError from Presign &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/1066 [<samp>(f06b2)</samp>](https://github.com/alchemy-run/distilled/commit/f06b2b2cb)
- **stripe**:
  - Carry the HTTP status on InvalidRequestError &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1082 [<samp>(13807)</samp>](https://github.com/alchemy-run/distilled/commit/138078345)
- **telemetry**:
  - Forward the caller's trace context when no exporter is installed &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/1053 [<samp>(34fa0)</samp>](https://github.com/alchemy-run/distilled/commit/34fa02750)
- **vercel**:
  - Send DNS record fields on createRecord and scope getDomainsRecord to a team &nbsp;-&nbsp; by **Patt O'Brien** in https://github.com/alchemy-run/distilled/issues/1133 [<samp>(3a862)</samp>](https://github.com/alchemy-run/distilled/commit/3a8625876)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.18...HEAD)

---

## v1.0.0-rc.18

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- A missing credential env var fails the call with ConfigError instead of dying &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/965 [<samp>(2f873)</samp>](https://github.com/alchemy-run/distilled/commit/2f873920a)
- Region.fromEnv and Endpoint.fromEnv fail typed instead of dying &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/966 [<samp>(d570d)</samp>](https://github.com/alchemy-run/distilled/commit/d570d68a3)
- **aws**:
  - Typed failures instead of defects in credentials, presign, streams and event streams &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/958 [<samp>(7bc98)</samp>](https://github.com/alchemy-run/distilled/commit/7bc981702)
  - Refuse path and host labels that address another resource with a typed InvalidInput &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1010 [<samp>(a9896)</samp>](https://github.com/alchemy-run/distilled/commit/a9896f87e)
- **axiom**:
  - Redact API tokens and notifier credentials in responses &nbsp;-&nbsp; by **mattespapier** in https://github.com/alchemy-run/distilled/issues/944 [<samp>(7832b)</samp>](https://github.com/alchemy-run/distilled/commit/7832b1a21)
- **core**:
  - Merge nested allOf property schemas in OpenAPI converter &nbsp;-&nbsp; by **sam** and **Michael K** in https://github.com/alchemy-run/distilled/issues/935 [<samp>(bc62a)</samp>](https://github.com/alchemy-run/distilled/commit/bc62a1fa4)
  - Config option/withDefault/orElse catch only a missing value &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/961 [<samp>(62a28)</samp>](https://github.com/alchemy-run/distilled/commit/62a28b832)
  - A ConfigProvider that cannot read its source fails with SourceError &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/962 [<samp>(4a402)</samp>](https://github.com/alchemy-run/distilled/commit/4a4028445)
  - Refuse a . or .. path label with a typed InvalidInput &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/963 [<samp>(89094)</samp>](https://github.com/alchemy-run/distilled/commit/89094c6a2)
  - One ConfigError: config readers fail with core ConfigError, ConfigMissing is removed &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/964 [<samp>(cc576)</samp>](https://github.com/alchemy-run/distilled/commit/cc5761c58)
  - Drop the NOPRIME env var &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/975 [<samp>(86bd5)</samp>](https://github.com/alchemy-run/distilled/commit/86bd53450)
- **fly-io**:
  - Redact add-on environment; mark secrets with patches &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1012 [<samp>(36e71)</samp>](https://github.com/alchemy-run/distilled/commit/36e710da7)
- **gcp**:
  - An endpoint override that is not an absolute URL fails with ConfigError &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/971 [<samp>(ead03)</samp>](https://github.com/alchemy-run/distilled/commit/ead038919)
  - Remove dead storage pause and v1 AgentService ops; type four more errors &nbsp;-&nbsp; by **sam** and **Michael K** in https://github.com/alchemy-run/distilled/issues/997 [<samp>(275f3)</samp>](https://github.com/alchemy-run/distilled/commit/275f3a701)

### &nbsp;&nbsp;&nbsp;🚀 Features

- Telemetry with spans defined by Smithy traits, for every SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/977 [<samp>(69620)</samp>](https://github.com/alchemy-run/distilled/commit/696203b4b)
- **aws4signer**:
  - SigV4A signing for EventBridge global endpoints &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/931 [<samp>(4baa9)</samp>](https://github.com/alchemy-run/distilled/commit/4baa93c7e)
- **benches**:
  - Repo size in benchmark comments and the dashboard &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/941 [<samp>(436bd)</samp>](https://github.com/alchemy-run/distilled/commit/436bd4e9b)
- **cloudflare**:
  - Accept rollout_active_grace_period on Container application create and update &nbsp;-&nbsp; by **Andoni Enriquez**, **Claude Opus 5.5** and **Michael K** in https://github.com/alchemy-run/distilled/issues/918 [<samp>(6ac77)</samp>](https://github.com/alchemy-run/distilled/commit/6ac779136)
  - Workflow jurisdiction &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/994 [<samp>(75e95)</samp>](https://github.com/alchemy-run/distilled/commit/75e95798e)
  - Update spec to 2026-10-29 &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/999 [<samp>(c27df)</samp>](https://github.com/alchemy-run/distilled/commit/c27df876a)
  - **workers**: Type Durable Object code_update_strategy &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1021 [<samp>(b5713)</samp>](https://github.com/alchemy-run/distilled/commit/b57136bad)
- **codegen**:
  - Convert in memory under generate; stop committing .generated-specs &nbsp;-&nbsp; by **sam** and **Michael K** in https://github.com/alchemy-run/distilled/issues/933 [<samp>(ae0d5)</samp>](https://github.com/alchemy-run/distilled/commit/ae0d5e257)
- **gcp**:
  - AlloyDB executeSql and typed Spanner DDL operation ids &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/987 [<samp>(1de00)</samp>](https://github.com/alchemy-run/distilled/commit/1de00de2b)
- **github**:
  - Webhook payload types, accept media types, repos.getById &nbsp;-&nbsp; by **sam** and **Michael K** in https://github.com/alchemy-run/distilled/issues/936 [<samp>(11ae2)</samp>](https://github.com/alchemy-run/distilled/commit/11ae2046b)
  - Link-header pagination; GraphQL Query SDK &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/983 [<samp>(0418e)</samp>](https://github.com/alchemy-run/distilled/commit/0418ebc5d)
- **planetscale**:
  - Add service token access operations &nbsp;-&nbsp; by **Jason Kuhrt** and **Michael K** in https://github.com/alchemy-run/distilled/issues/1006 [<samp>(394a0)</samp>](https://github.com/alchemy-run/distilled/commit/394a0e6af)
- **prisma**:
  - Domain ownership operations and typed DomainOwnershipRequired &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1007 [<samp>(02e18)</samp>](https://github.com/alchemy-run/distilled/commit/02e187701)
- **telemetry**:
  - Semconv v1.44: Azure resource group, Bedrock GenAI attributes &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/995 [<samp>(158a0)</samp>](https://github.com/alchemy-run/distilled/commit/158a0caf1)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- Typed failures for bad coinbase keys, gcp ADC files and non-Latin-1 Basic credentials &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/959 [<samp>(25796)</samp>](https://github.com/alchemy-run/distilled/commit/2579674f0)
- Withhold sensitive response bodies in seven more hand-written protocols &nbsp;-&nbsp; by **mattespapier** and **Michael K** in https://github.com/alchemy-run/distilled/issues/945 [<samp>(76c8e)</samp>](https://github.com/alchemy-run/distilled/commit/76c8e6593)
- Typed errors and schema fixes from release prep &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1022 [<samp>(f62ae)</samp>](https://github.com/alchemy-run/distilled/commit/f62ae9c6e)
- **aws**:
  - Strict mode fails a modeled event-stream event that does not match its schema &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/967 [<samp>(e4458)</samp>](https://github.com/alchemy-run/distilled/commit/e4458ec26)
  - Endpoint rule errors fail with EndpointError, not retried &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/968 [<samp>(06a73)</samp>](https://github.com/alchemy-run/distilled/commit/06a732b89)
  - Keep the original stream error instead of re-wrapping it &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/969 [<samp>(07996)</samp>](https://github.com/alchemy-run/distilled/commit/07996e201)
  - Refuse an event-stream prelude length below the 16-byte minimum &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/973 [<samp>(3f88d)</samp>](https://github.com/alchemy-run/distilled/commit/3f88de4b6)
  - Working browser builds without changing what Node loads &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/974 [<samp>(09a9a)</samp>](https://github.com/alchemy-run/distilled/commit/09a9abcf9)
  - Redact sensitive members of responses that do not match their schema &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1011 [<samp>(be250)</samp>](https://github.com/alchemy-run/distilled/commit/be250adfa)
  - Keep sensitive members redacted in an event that fails to decode &nbsp;-&nbsp; by **mattespapier** in https://github.com/alchemy-run/distilled/issues/953 [<samp>(f529e)</samp>](https://github.com/alchemy-run/distilled/commit/f529eede3)
  - **ec2**: Type IdempotentParameterMismatch on CreateVolume and RunInstances &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/984 [<samp>(09397)</samp>](https://github.com/alchemy-run/distilled/commit/093970e1b)
  - **ecs**: Type ServiceLinkedRoleNotAssumable on PutClusterCapacityProviders &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/928 [<samp>(9eddd)</samp>](https://github.com/alchemy-run/distilled/commit/9edddffb1)
  - **s3**: Type InvalidAccessKeyId on every operation &nbsp;-&nbsp; by **Michael K** and **mattespapier** in https://github.com/alchemy-run/distilled/issues/1014 [<samp>(8ae94)</samp>](https://github.com/alchemy-run/distilled/commit/8ae945e3a)
  - **sns**: Type FifoTopicDataProtectionUnsupported on data protection policy ops &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/929 [<samp>(05f07)</samp>](https://github.com/alchemy-run/distilled/commit/05f07bf1c)
- **bench**:
  - Time added latency's call and roundtrip together &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/957 [<samp>(c7017)</samp>](https://github.com/alchemy-run/distilled/commit/c7017b88b)
- **cloudflare**:
  - Paginate queues listQueues &nbsp;-&nbsp; by **Andoni Enriquez**, **Claude Opus 5.5** and **Michael K** in https://github.com/alchemy-run/distilled/issues/919 [<samp>(c9a78)</samp>](https://github.com/alchemy-run/distilled/commit/c9a786098)
  - Stop page pagination when result_info shows the last page &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/937 [<samp>(dfd18)</samp>](https://github.com/alchemy-run/distilled/commit/dfd18f6d9)
  - Type the Container network configuration &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/988 [<samp>(f9782)</samp>](https://github.com/alchemy-run/distilled/commit/f9782bf4e)
  - Declare Forbidden on every operation &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/989 [<samp>(e3678)</samp>](https://github.com/alchemy-run/distilled/commit/e3678a32e)
  - Workflow instance params are any JSON value &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/996 [<samp>(6cd6b)</samp>](https://github.com/alchemy-run/distilled/commit/6cd6b86dd)
  - Type WorkflowInternalError on workflow instance operations &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1008 [<samp>(3f8d4)</samp>](https://github.com/alchemy-run/distilled/commit/3f8d4017d)
  - **dns**: Drop foundation_dns from DNS settings requests &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/930 [<samp>(4a11a)</samp>](https://github.com/alchemy-run/distilled/commit/4a11aeafc)
  - **email_routing**: Type patchDns missing-subdomain error &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1004 [<samp>(dde8f)</samp>](https://github.com/alchemy-run/distilled/commit/dde8f025e)
  - **workers**: Type UnknownWorkerEntrypoint on Worker uploads &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1009 [<samp>(21459)</samp>](https://github.com/alchemy-run/distilled/commit/21459ed61)
- **coinbase**:
  - Map an error body that is not the Coinbase envelope by HTTP status &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/972 [<samp>(4db06)</samp>](https://github.com/alchemy-run/distilled/commit/4db069e30)
- **core**:
  - Typed failures for body reads, reused catchers, null pages and malformed GraphQL responses &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/960 [<samp>(a9703)</samp>](https://github.com/alchemy-run/distilled/commit/a97030f1a)
  - Redact sensitive map values and list elements when decoding a response &nbsp;-&nbsp; by **mattespapier** and **Michael K** in https://github.com/alchemy-run/distilled/issues/942 [<samp>(c005d)</samp>](https://github.com/alchemy-run/distilled/commit/c005db2c8)
- **gcp**:
  - A failed metadata project-id read fails the credentials instead of leaving project unset &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/970 [<samp>(25088)</samp>](https://github.com/alchemy-run/distilled/commit/250886bf6)
  - Type Bigtable's 400 for a table that isn't ready &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/993 [<samp>(e1e01)</samp>](https://github.com/alchemy-run/distilled/commit/e1e01814b)
  - Type GovernedAgentNotFound; model v1 ragManagedVertexVectorSearch &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/1018 [<samp>(281a3)</samp>](https://github.com/alchemy-run/distilled/commit/281a3de5b)
  - **pubsub**: Type BigQueryServiceAccountNotReady on subscriptions create/patch &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/985 [<samp>(5b149)</samp>](https://github.com/alchemy-run/distilled/commit/5b149e5ae)
- **scripts**:
  - Stub service modules that export op aliases &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/926 [<samp>(032eb)</samp>](https://github.com/alchemy-run/distilled/commit/032ebf41a)
- **telemetry**:
  - Span timing for streamed responses (GenAI streams cover the stream, others end at headers) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/1016 [<samp>(3c5d2)</samp>](https://github.com/alchemy-run/distilled/commit/3c5d2a3cd)

### &nbsp;&nbsp;&nbsp;🏎 Performance

- **build**:
  - Cut bundle-lib peak memory by building services separately &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/922 [<samp>(1ab88)</samp>](https://github.com/alchemy-run/distilled/commit/1ab88b3df)
  - Halve bundle-lib memory and cut its time 4-7x &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/934 [<samp>(26512)</samp>](https://github.com/alchemy-run/distilled/commit/26512492a)
- **codegen**:
  - Apply post-processing edits in one pass &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/938 [<samp>(0021b)</samp>](https://github.com/alchemy-run/distilled/commit/0021bace3)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.17...HEAD)

---

## v1.0.0-rc.17

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- **core**: Remove lazy service stubs &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/916 [<samp>(cd361)</samp>](https://github.com/alchemy-run/distilled/commit/cd36178fa)

### &nbsp;&nbsp;&nbsp;🚀 Features

- **cloudflare**: Type SQL custom alerts and Workers Issues automations &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/923 [<samp>(0a258)</samp>](https://github.com/alchemy-run/distilled/commit/0a25891cc)
- **core**: Opt-in lazy service stubs behind the distilled-lazy condition &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/917 [<samp>(07830)</samp>](https://github.com/alchemy-run/distilled/commit/07830aae3)
- **fly-io**: Builders service with ensureDepotRemoteBuilder &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/925 [<samp>(a245b)</samp>](https://github.com/alchemy-run/distilled/commit/a245bf5b9)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **aws**:
  - **glue**: Type Lake Formation denial on deleteDatabase &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/924 [<samp>(96cf2)</samp>](https://github.com/alchemy-run/distilled/commit/96cf26b6a)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.16...HEAD)

---

## v1.0.0-rc.16

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- Cut SDK bundle size, import memory and call latency; add per-SDK benchmark dashboard &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/873 [<samp>(c503e)</samp>](https://github.com/alchemy-run/distilled/commit/c503e2393)
- **cloudflare**: One Container application type per scheduling policy &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/909 [<samp>(ec259)</samp>](https://github.com/alchemy-run/distilled/commit/ec2590f89)
- **core**: Add the additionalProperties validation mode; strict rejects unmodeled keys &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/899 [<samp>(4e3b8)</samp>](https://github.com/alchemy-run/distilled/commit/4e3b88f8e)
- **core,railway**: Type and decode sensitive GraphQL fields as Redacted &nbsp;-&nbsp; by **mattespapier** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/869 [<samp>(b013e)</samp>](https://github.com/alchemy-run/distilled/commit/b013eeadb)
- **fly-io**: Redact newly created app deploy tokens &nbsp;-&nbsp; by **mattespapier** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/865 [<samp>(2c284)</samp>](https://github.com/alchemy-run/distilled/commit/2c284d5ac)
- **onepassword**: Add the Events, Users, OAuth and Partnership APIs; move Connect into a service &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/896 [<samp>(c661e)</samp>](https://github.com/alchemy-run/distilled/commit/c661e8e40)

### &nbsp;&nbsp;&nbsp;🚀 Features

- **aws**:
  - Bump spec mirror for Lambda Web Functions (lambda-web, lambda-core) &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/878 [<samp>(044b6)</samp>](https://github.com/alchemy-run/distilled/commit/044b69039)
- **aws4signer**:
  - Add @distilled.cloud/aws4signer standalone SigV4 signer &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/888 [<samp>(7b13f)</samp>](https://github.com/alchemy-run/distilled/commit/7b13f2f9e)
  - AwsClient, presign and host-based scope guessing, matching aws4fetch &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/893 [<samp>(f530c)</samp>](https://github.com/alchemy-run/distilled/commit/f530c2d55)
- **boat-dev**:
  - Regenerate from the 2026-10-22 spec &nbsp;-&nbsp; by **Jeremy Osih** in https://github.com/alchemy-run/distilled/issues/904 [<samp>(cc993)</samp>](https://github.com/alchemy-run/distilled/commit/cc993734f)
- **cloudflare**:
  - Regenerate from the 2026-10-21 spec; add R2 Local Uploads ops &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/898 [<samp>(6b7ba)</samp>](https://github.com/alchemy-run/distilled/commit/6b7baf62a)
- **core,azure**:
  - Decode T.Header output members; expose Azure long-running operation headers &nbsp;-&nbsp; by **Michael K (Pear)** and **Maxwell Brown** in https://github.com/alchemy-run/distilled/issues/905 [<samp>(e4701)</samp>](https://github.com/alchemy-run/distilled/commit/e4701be45)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- Run bundle-lib on Windows &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/887 [<samp>(3d770)</samp>](https://github.com/alchemy-run/distilled/commit/3d7706eb9)
- Type Cloudflare AI Search deletion-in-progress and GCP CES version-in-use errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/885 [<samp>(eb746)</samp>](https://github.com/alchemy-run/distilled/commit/eb746e257)
- **aws**:
  - Renew an expired SSO access token with the cached refresh token &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/890 [<samp>(82e0e)</samp>](https://github.com/alchemy-run/distilled/commit/82e0e9dfa)
  - Don't repeat the bucket in path-style S3 requests &nbsp;-&nbsp; by **Ethan Shumate** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/663 [<samp>(d7ed7)</samp>](https://github.com/alchemy-run/distilled/commit/d7ed7c47d)
  - Stop swallowing errors in the endpoint resolver &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/892 [<samp>(fb050)</samp>](https://github.com/alchemy-run/distilled/commit/fb05095fc)
  - Read sso-session sections from AWS_CONFIG_FILE &nbsp;-&nbsp; by **Michael K (Pear)** and **William Blazer** in https://github.com/alchemy-run/distilled/issues/912 [<samp>(3ea29)</samp>](https://github.com/alchemy-run/distilled/commit/3ea2974a3)
  - **datazone**: Type EnvironmentBlueprintConfigurationInUse on deleteEnvironmentBlueprintConfiguration &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/910 [<samp>(3d5c9)</samp>](https://github.com/alchemy-run/distilled/commit/3d5c9df64)
  - **emr-containers**: Type EksClusterConnectionUpdating on createVirtualCluster &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/908 [<samp>(338f4)</samp>](https://github.com/alchemy-run/distilled/commit/338f4c92b)
  - **lambda**: Type IAM and security-group propagation errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/879 [<samp>(a6517)</samp>](https://github.com/alchemy-run/distilled/commit/a65178cea)
  - **lambda-web**: Type ExecutionRoleNotAssumable &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/874 [<samp>(8bd88)</samp>](https://github.com/alchemy-run/distilled/commit/8bd88a5fe)
- **cloudflare**:
  - Paginate observability destinations &nbsp;-&nbsp; by **Yannic Charlon** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/881 [<samp>(f8e56)</samp>](https://github.com/alchemy-run/distilled/commit/f8e560af0)
  - Keep the response body when an error envelope has no errors[0].message &nbsp;-&nbsp; by **TBIQ007**, **TBIQ** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/827 [<samp>(8c444)</samp>](https://github.com/alchemy-run/distilled/commit/8c44428f8)
  - Stop double-wrapping the endpoint healthcheck list &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/901 [<samp>(840b9)</samp>](https://github.com/alchemy-run/distilled/commit/840b97149)
  - Keep destinationConf on observability destination responses, now optional &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/902 [<samp>(b6595)</samp>](https://github.com/alchemy-run/distilled/commit/b65951432)
  - Paginate hyperdrive listConfigs and type the name-exists error &nbsp;-&nbsp; by **Matthias Pichler** and **Claude Fable 5.1** in https://github.com/alchemy-run/distilled/issues/825 [<samp>(c63a0)</samp>](https://github.com/alchemy-run/distilled/commit/c63a0ace7)
  - **ai**: Keep slashes in runAi model names; type InputTooBig &nbsp;-&nbsp; by **sam**, **Claude Fable 5.1** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/863 [<samp>(4ba45)</samp>](https://github.com/alchemy-run/distilled/commit/4ba4575d8)
  - **r2**: PutBucketLocalUploads response omits enabled &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/911 [<samp>(6fb92)</samp>](https://github.com/alchemy-run/distilled/commit/6fb929209)
- **core**:
  - Extract large pagination arrays without stack overflow &nbsp;-&nbsp; by **Ibrahim Elkamali** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/880 [<samp>(62c61)</samp>](https://github.com/alchemy-run/distilled/commit/62c616f5b)
  - Refuse a "." or ".." path label before sending &nbsp;-&nbsp; by **mattespapier** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/840 [<samp>(4fa89)</samp>](https://github.com/alchemy-run/distilled/commit/4fa89cfbc)
  - Keep GraphQL field tables when the client is bundled &nbsp;-&nbsp; by **mattespapier** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/841 [<samp>(e59fe)</samp>](https://github.com/alchemy-run/distilled/commit/e59fe880a)
  - Unwrap Redacted GraphQL variables before encoding and field dedup &nbsp;-&nbsp; by **mattespapier** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/868 [<samp>(f7466)</samp>](https://github.com/alchemy-run/distilled/commit/f74669bdd)
  - Redact sensitive fields when a response fails to parse &nbsp;-&nbsp; by **mattespapier** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/839 [<samp>(12751)</samp>](https://github.com/alchemy-run/distilled/commit/12751a703)
- **core,turbopuffer**:
  - Keep additionalProperties on OpenAPI objects that also declare properties &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/897 [<samp>(63b16)</samp>](https://github.com/alchemy-run/distilled/commit/63b168d07)
- **digitalocean**:
  - Paginate list operations, type page links, add duplicate-key and unknown-tag errors &nbsp;-&nbsp; by **Ricardo**, **Claude Fable 5.1** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/822 [<samp>(9892e)</samp>](https://github.com/alchemy-run/distilled/commit/9892e563f)
- **doppler**:
  - Accept any secret name, null values and full config inheritance &nbsp;-&nbsp; by **Patt O'Brien** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/876 [<samp>(65aaf)</samp>](https://github.com/alchemy-run/distilled/commit/65aaf6d9b)
- **fly-io**:
  - Accept a null next_continuation_token from listSprites &nbsp;-&nbsp; by **mattespapier** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/864 [<samp>(1defd)</samp>](https://github.com/alchemy-run/distilled/commit/1defd96d3)
  - Redact sensitive fields in GraphQL add-on responses &nbsp;-&nbsp; by **mattespapier** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/867 [<samp>(45e1f)</samp>](https://github.com/alchemy-run/distilled/commit/45e1f51df)
- **gcp**:
  - Type HTTP 412 on storage objects.delete and objects.patch &nbsp;-&nbsp; by **Lucas Duailibe** in https://github.com/alchemy-run/distilled/issues/877 [<samp>(4cd62)</samp>](https://github.com/alchemy-run/distilled/commit/4cd626765)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.15...HEAD)

---

## v1.0.0-rc.15

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **cloudflare**: Ssh connection rules on reusable Access policies, keep service_auth_401_redirect &nbsp;-&nbsp; by **Damjan Znidarsic** and **Sam Goodwin** in https://github.com/alchemy-run/distilled/issues/658 [<samp>(81fea)</samp>](https://github.com/alchemy-run/distilled/commit/81fea8548)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.14...HEAD)

---

## v1.0.0-rc.14

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- Credential providers take secrets as Redacted only &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/710 [<samp>(ca81e)</samp>](https://github.com/alchemy-run/distilled/commit/ca81ed2f9)
- **gcp**: FromWorkloadIdentity credentials (workload identity federation) &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/712 [<samp>(703f0)</samp>](https://github.com/alchemy-run/distilled/commit/703f0d884)

### &nbsp;&nbsp;&nbsp;🚀 Features

- K2 + Pipelines ingest (cloudflare) and Apache Iceberg REST Catalog SDK &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/730 [<samp>(fb909)</samp>](https://github.com/alchemy-run/distilled/commit/fb909f88e)
- **acme**:
  - Convert the SDK from RFC 8555 &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/852 [<samp>(424e5)</samp>](https://github.com/alchemy-run/distilled/commit/424e54104)
- **adyen**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/759 [<samp>(a5189)</samp>](https://github.com/alchemy-run/distilled/commit/a5189aec3)
- **apache-superset**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/761 [<samp>(59ce4)</samp>](https://github.com/alchemy-run/distilled/commit/59ce4ddb4)
- **archil**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/755 [<samp>(17de2)</samp>](https://github.com/alchemy-run/distilled/commit/17de22511)
- **argocd**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/756 [<samp>(3e0f4)</samp>](https://github.com/alchemy-run/distilled/commit/3e0f47c32)
- **auth0**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/757 [<samp>(587db)</samp>](https://github.com/alchemy-run/distilled/commit/587db8a3b)
- **aws**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/743 [<samp>(8dffe)</samp>](https://github.com/alchemy-run/distilled/commit/8dffe77b3)
  - **auto-scaling**: Type InvalidIamInstanceProfile on create/updateAutoScalingGroup &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/764 [<samp>(d6ae0)</samp>](https://github.com/alchemy-run/distilled/commit/d6ae0c898)
  - **ec2**: Type ClientVpnEndpointCreationInProgress on createClientVpnEndpoint &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/830 [<samp>(2df2d)</samp>](https://github.com/alchemy-run/distilled/commit/2df2d5f4e)
  - **ses**: Type ReceiptRuleRoleNotAssumable on receipt rule create/update &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/753 [<samp>(02984)</samp>](https://github.com/alchemy-run/distilled/commit/02984c254)
- **axiom**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/742 [<samp>(0803d)</samp>](https://github.com/alchemy-run/distilled/commit/0803d6152)
- **azure**:
  - Greedy ARM scope labels and typed Azure errors &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/687 [<samp>(08829)</samp>](https://github.com/alchemy-run/distilled/commit/08829c695)
  - Quota, relationships and hybridnetwork patches + typed errors &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/719 [<samp>(877aa)</samp>](https://github.com/alchemy-run/distilled/commit/877aac922)
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/751 [<samp>(1abeb)</samp>](https://github.com/alchemy-run/distilled/commit/1abebeb9e)
- **boat-dev**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/758 [<samp>(5137b)</samp>](https://github.com/alchemy-run/distilled/commit/5137bc5a1)
- **celld, fly-io**:
  - Read the hand-written specs from their mirrors &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/854 [<samp>(676ad)</samp>](https://github.com/alchemy-run/distilled/commit/676ad9b26)
- **chronosphere**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/760 [<samp>(3f69a)</samp>](https://github.com/alchemy-run/distilled/commit/3f69a17c8)
- **clerk**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/768 [<samp>(2fb67)</samp>](https://github.com/alchemy-run/distilled/commit/2fb67bae7)
- **cloudflare**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/727 [<samp>(0807b)</samp>](https://github.com/alchemy-run/distilled/commit/0807b95e9)
  - Support Workers Issues observability &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/728 [<samp>(bd6ae)</samp>](https://github.com/alchemy-run/distilled/commit/bd6aeee52)
  - Artifacts events: Worker event triggers and subscription sources &nbsp;-&nbsp; by **Matthew Aylward**, **Butch78**, **Claude Opus 5.5** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/705 [<samp>(71e1f)</samp>](https://github.com/alchemy-run/distilled/commit/71e1fb450)
  - Add observability.issues + redact_query_string to script upload metadata &nbsp;-&nbsp; by **viz** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/700 [<samp>(9c986)</samp>](https://github.com/alchemy-run/distilled/commit/9c9862d2b)
  - Add Worker upload metadata exports &nbsp;-&nbsp; by **Alex**, **Claude Opus 5.5** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/589 [<samp>(9aff5)</samp>](https://github.com/alchemy-run/distilled/commit/9aff5a2ac)
  - Support the Durable Object Container API &nbsp;-&nbsp; by **Dan van der Merwe** and **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/685 [<samp>(490a2)</samp>](https://github.com/alchemy-run/distilled/commit/490a23b0f)
  - Exports on Worker Preview deployments &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/870 [<samp>(6e75f)</samp>](https://github.com/alchemy-run/distilled/commit/6e75fecd2)
- **codegen**:
  - Stamp distilled.generatedAt in each SDK's package.json &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/845 [<samp>(21dc2)</samp>](https://github.com/alchemy-run/distilled/commit/21dc2dddd)
  - Stamp distilled.specUpdatedAt next to generatedAt &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/846 [<samp>(cced6)</samp>](https://github.com/alchemy-run/distilled/commit/cced62a87)
- **coinbase**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/736 [<samp>(a5bb7)</samp>](https://github.com/alchemy-run/distilled/commit/a5bb7b42d)
- **coolify**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/772 [<samp>(37778)</samp>](https://github.com/alchemy-run/distilled/commit/37778a0bb)
- **core**:
  - Patch audit in core, with a generate-time patch stage &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/714 [<samp>(d7039)</samp>](https://github.com/alchemy-run/distilled/commit/d7039a080)
  - Apply Smithy patches before the verbNoun rename &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/818 [<samp>(56741)</samp>](https://github.com/alchemy-run/distilled/commit/56741e3f0)
- **customerio**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/767 [<samp>(ca07f)</samp>](https://github.com/alchemy-run/distilled/commit/ca07fd58f)
- **datadog**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/775 [<samp>(72dcf)</samp>](https://github.com/alchemy-run/distilled/commit/72dcf015a)
- **daytona**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/771 [<samp>(d6ab5)</samp>](https://github.com/alchemy-run/distilled/commit/d6ab57fd8)
- **digitalocean**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/766 [<samp>(2c751)</samp>](https://github.com/alchemy-run/distilled/commit/2c7517159)
- **discord**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/734 [<samp>(45a68)</samp>](https://github.com/alchemy-run/distilled/commit/45a68016e)
- **docker**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/769 [<samp>(01599)</samp>](https://github.com/alchemy-run/distilled/commit/01599386a)
- **doppler**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/774 [<samp>(dead2)</samp>](https://github.com/alchemy-run/distilled/commit/dead2296c)
- **elasticsearch**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/770 [<samp>(9ee11)</samp>](https://github.com/alchemy-run/distilled/commit/9ee112738)
- **expo-eas**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/737 [<samp>(0d855)</samp>](https://github.com/alchemy-run/distilled/commit/0d855ca67)
- **fly-io**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/741 [<samp>(076c2)</samp>](https://github.com/alchemy-run/distilled/commit/076c254d5)
  - Build sprites and add-ons from the spec mirror &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/849 [<samp>(b841f)</samp>](https://github.com/alchemy-run/distilled/commit/b841ff257)
- **forgejo**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/783 [<samp>(c55c1)</samp>](https://github.com/alchemy-run/distilled/commit/c55c134f0)
- **gcp**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/763 [<samp>(9b10b)</samp>](https://github.com/alchemy-run/distilled/commit/9b10b9258)
  - Application Default Credentials (fromApplicationDefault) &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/831 [<samp>(566fc)</samp>](https://github.com/alchemy-run/distilled/commit/566fc5fc0)
  - Mirror the Storage Insights v1 discovery doc &nbsp;-&nbsp; by **Bartek**, **Claude Opus 5.5**, **sam** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/828 [<samp>(1db06)</samp>](https://github.com/alchemy-run/distilled/commit/1db06c7e1)
- **github**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/773 [<samp>(c4a1e)</samp>](https://github.com/alchemy-run/distilled/commit/c4a1ecab7)
- **google-workspace**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/802 [<samp>(165c1)</samp>](https://github.com/alchemy-run/distilled/commit/165c1b0d8)
- **grafana**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/784 [<samp>(387e3)</samp>](https://github.com/alchemy-run/distilled/commit/387e30c64)
- **growthbook**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/777 [<samp>(f69da)</samp>](https://github.com/alchemy-run/distilled/commit/f69da861c)
- **gusto**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/780 [<samp>(434ef)</samp>](https://github.com/alchemy-run/distilled/commit/434efb2b4)
- **hetzner**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/740 [<samp>(9ffe1)</samp>](https://github.com/alchemy-run/distilled/commit/9ffe11447)
- **hostinger**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/778 [<samp>(dcb1b)</samp>](https://github.com/alchemy-run/distilled/commit/dcb1bf184)
- **huggingface**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/739 [<samp>(bf695)</samp>](https://github.com/alchemy-run/distilled/commit/bf695406b)
- **infisical**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/782 [<samp>(cbd3a)</samp>](https://github.com/alchemy-run/distilled/commit/cbd3a7987)
- **inngest**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/776 [<samp>(2b588)</samp>](https://github.com/alchemy-run/distilled/commit/2b5884807)
- **intercom**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/781 [<samp>(36e7f)</samp>](https://github.com/alchemy-run/distilled/commit/36e7f3d2e)
- **kubernetes**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/785 [<samp>(8d9ed)</samp>](https://github.com/alchemy-run/distilled/commit/8d9ed20bc)
- **launchdarkly**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/779 [<samp>(21466)</samp>](https://github.com/alchemy-run/distilled/commit/214667265)
- **mercury**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/788 [<samp>(8aa2d)</samp>](https://github.com/alchemy-run/distilled/commit/8aa2d0d9f)
- **metabase**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/791 [<samp>(4eacc)</samp>](https://github.com/alchemy-run/distilled/commit/4eacc9a78)
- **modal**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/738 [<samp>(eae71)</samp>](https://github.com/alchemy-run/distilled/commit/eae71fa81)
- **modrinth**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/786 [<samp>(1b53d)</samp>](https://github.com/alchemy-run/distilled/commit/1b53d50b6)
- **mongodb-atlas**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/735 [<samp>(650e6)</samp>](https://github.com/alchemy-run/distilled/commit/650e6bf50)
- **neon**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/748 [<samp>(1c946)</samp>](https://github.com/alchemy-run/distilled/commit/1c946073a)
- **notion**:
  - Add the Notion SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/855 [<samp>(40a95)</samp>](https://github.com/alchemy-run/distilled/commit/40a9500a7)
- **okta**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/793 [<samp>(09275)</samp>](https://github.com/alchemy-run/distilled/commit/092750720)
- **onepassword**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/787 [<samp>(21293)</samp>](https://github.com/alchemy-run/distilled/commit/21293af0d)
- **opencode**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/794 [<samp>(6cdf6)</samp>](https://github.com/alchemy-run/distilled/commit/6cdf6f986)
- **ovh**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/790 [<samp>(3be8a)</samp>](https://github.com/alchemy-run/distilled/commit/3be8abd73)
- **paypal**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/789 [<samp>(1c9d5)</samp>](https://github.com/alchemy-run/distilled/commit/1c9d591e4)
- **plaid**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/800 [<samp>(ee0ef)</samp>](https://github.com/alchemy-run/distilled/commit/ee0ef3696)
- **planetscale**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/747 [<samp>(f6883)</samp>](https://github.com/alchemy-run/distilled/commit/f68836875)
- **polar**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/732 [<samp>(04334)</samp>](https://github.com/alchemy-run/distilled/commit/043349b95)
- **porkbun**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/796 [<samp>(7b99d)</samp>](https://github.com/alchemy-run/distilled/commit/7b99d88c9)
- **posthog**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/765 [<samp>(03f99)</samp>](https://github.com/alchemy-run/distilled/commit/03f9946a3)
- **prisma**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Kristof Siket**, **Claude Opus 5.5**, **sam** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/659 [<samp>(a8e37)</samp>](https://github.com/alchemy-run/distilled/commit/a8e3756ac)
- **railway**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/746 [<samp>(f1ab2)</samp>](https://github.com/alchemy-run/distilled/commit/f1ab215c7)
- **redis-cloud**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/803 [<samp>(ff666)</samp>](https://github.com/alchemy-run/distilled/commit/ff66635dd)
- **remote**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/795 [<samp>(bbad5)</samp>](https://github.com/alchemy-run/distilled/commit/bbad55364)
- **render**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/799 [<samp>(8623c)</samp>](https://github.com/alchemy-run/distilled/commit/8623cae72)
- **resend**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/798 [<samp>(08370)</samp>](https://github.com/alchemy-run/distilled/commit/083707f30)
- **s2**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/797 [<samp>(d2770)</samp>](https://github.com/alchemy-run/distilled/commit/d2770ac88)
- **sentry**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/801 [<samp>(f8e67)</samp>](https://github.com/alchemy-run/distilled/commit/f8e676980)
- **slack**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/816 [<samp>(a77c0)</samp>](https://github.com/alchemy-run/distilled/commit/a77c0102f)
- **slack, meilisearch**:
  - Read the spec from their mirrors &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/844 [<samp>(61283)</samp>](https://github.com/alchemy-run/distilled/commit/612830516)
- **spacetimedb**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/805 [<samp>(e5260)</samp>](https://github.com/alchemy-run/distilled/commit/e526057e1)
- **specs**:
  - Mirror Slack, fix the Meilisearch mirror, link Iceberg &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/842 [<samp>(778c6)</samp>](https://github.com/alchemy-run/distilled/commit/778c6d41c)
  - Fix the fly-io mirror and add Sprites and the GraphQL schema &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/847 [<samp>(715b1)</samp>](https://github.com/alchemy-run/distilled/commit/715b1bd70)
  - Mirror the ZeroSSL API reference &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/848 [<samp>(932b9)</samp>](https://github.com/alchemy-run/distilled/commit/932b95a96)
  - Mirror RFC 8555 for the ACME SDK &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/850 [<samp>(67746)</samp>](https://github.com/alchemy-run/distilled/commit/677463270)
  - Ship hand-written models through spec mirrors (celld, fly-io mpg) &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/853 [<samp>(3f8ab)</samp>](https://github.com/alchemy-run/distilled/commit/3f8ab328d)
- **squarespace**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/813 [<samp>(02e89)</samp>](https://github.com/alchemy-run/distilled/commit/02e891147)
- **stackit**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/810 [<samp>(72dca)</samp>](https://github.com/alchemy-run/distilled/commit/72dca34e4)
- **stripe**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/792 [<samp>(3f2f2)</samp>](https://github.com/alchemy-run/distilled/commit/3f2f2b380)
- **supabase**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/750 [<samp>(c470f)</samp>](https://github.com/alchemy-run/distilled/commit/c470fd9db)
- **surrealdb**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/804 [<samp>(5b16f)</samp>](https://github.com/alchemy-run/distilled/commit/5b16fedf0)
- **temporal**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/812 [<samp>(24f07)</samp>](https://github.com/alchemy-run/distilled/commit/24f077afa)
- **trigger-dev**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/806 [<samp>(03690)</samp>](https://github.com/alchemy-run/distilled/commit/03690c5e4)
- **turbopuffer**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/809 [<samp>(98a3a)</samp>](https://github.com/alchemy-run/distilled/commit/98a3a8d34)
- **turso**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/745 [<samp>(f8ffc)</samp>](https://github.com/alchemy-run/distilled/commit/f8ffc6166)
  - Type API token errors, redact minted tokens &nbsp;-&nbsp; by **sam** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/838 [<samp>(30219)</samp>](https://github.com/alchemy-run/distilled/commit/302193da7)
- **typesense**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/744 [<samp>(e0110)</samp>](https://github.com/alchemy-run/distilled/commit/e011014b8)
- **unkey**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/808 [<samp>(5273a)</samp>](https://github.com/alchemy-run/distilled/commit/5273a84d9)
- **vanta**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/811 [<samp>(accb3)</samp>](https://github.com/alchemy-run/distilled/commit/accb3b911)
- **vercel**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/749 [<samp>(271d3)</samp>](https://github.com/alchemy-run/distilled/commit/271d30550)
- **whop**:
  - Regenerate from the 2026-10-05 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/807 [<samp>(b403b)</samp>](https://github.com/alchemy-run/distilled/commit/b403b898b)
  - Read the spec from its mirror; regenerate from 2026-09-25 &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/843 [<samp>(9b6be)</samp>](https://github.com/alchemy-run/distilled/commit/9b6be4f8d)
- **workos**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/762 [<samp>(51943)</samp>](https://github.com/alchemy-run/distilled/commit/51943fb9b)
- **xata**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/815 [<samp>(df7be)</samp>](https://github.com/alchemy-run/distilled/commit/df7be0b95)
- **zendesk**:
  - Regenerate from the 2026-10-06 spec &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/814 [<samp>(707ca)</samp>](https://github.com/alchemy-run/distilled/commit/707ca83ab)
- **zerossl**:
  - Convert the SDK from ZeroSSL's Markdown API reference &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/851 [<samp>(4a7d0)</samp>](https://github.com/alchemy-run/distilled/commit/4a7d0e825)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **acme**:
  - Problem documents without detail decode to their typed error &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/723 [<samp>(c7e81)</samp>](https://github.com/alchemy-run/distilled/commit/c7e818d83)
- **aws**:
  - Send eventPayload members of input event streams as raw frames &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/722 [<samp>(4f3dc)</samp>](https://github.com/alchemy-run/distilled/commit/4f3dce00e)
  - Bind empty-prefix response headers and raw string payloads in restJson1 &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/720 [<samp>(8a0ce)</samp>](https://github.com/alchemy-run/distilled/commit/8a0cebf48)
  - Keep "/" in greedy URI labels &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/721 [<samp>(8ea7a)</samp>](https://github.com/alchemy-run/distilled/commit/8ea7a5cf9)
- **azure**:
  - Type ParameterOutOfRange and LocationNotAvailableForResourceGroup &nbsp;-&nbsp; by **Maxwell Brown**, **Claude Opus 5.5** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/693 [<samp>(c24c2)</samp>](https://github.com/alchemy-run/distilled/commit/c24c295ea)
- **cloudflare**:
  - Type Workers Builds repository configuration errors &nbsp;-&nbsp; by **sam** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/629 [<samp>(426af)</samp>](https://github.com/alchemy-run/distilled/commit/426af50e5)
  - Keep zone_id and domain on email.sending queue subscription sources &nbsp;-&nbsp; by **0xMilkEnjoyer** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/689 [<samp>(1117b)</samp>](https://github.com/alchemy-run/distilled/commit/1117b0ac3)
  - Keep the map when the docs list a map's value cases &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/729 [<samp>(efe6e)</samp>](https://github.com/alchemy-run/distilled/commit/efe6ea9bf)
  - Type the in-use 400 on deleteMtlsCertificate &nbsp;-&nbsp; by **TBIQ007** in https://github.com/alchemy-run/distilled/issues/829 [<samp>(2157b)</samp>](https://github.com/alchemy-run/distilled/commit/2157bf3ed)
  - Type the containers DurableObjectNamespaceNotFound error &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/859 [<samp>(7cec2)</samp>](https://github.com/alchemy-run/distilled/commit/7cec261f9)
  - Send declarative exports on dispatch script uploads &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/860 [<samp>(88818)</samp>](https://github.com/alchemy-run/distilled/commit/8881801e7)
  - Type dispatch_namespace on Durable Object namespace listings &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/861 [<samp>(f445f)</samp>](https://github.com/alchemy-run/distilled/commit/f445ff754)
  - Type WorkerHasNoVersions on getDispatchNamespaceScriptSetting &nbsp;-&nbsp; by **Pedro Toledo** in https://github.com/alchemy-run/distilled/issues/866 [<samp>(5f4a8)</samp>](https://github.com/alchemy-run/distilled/commit/5f4a89531)
  - Type hyperdrive destination_not_found as HyperdriveOriginUnavailable &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/871 [<samp>(f8064)</samp>](https://github.com/alchemy-run/distilled/commit/f8064b680)
  - **bot-management**: Decode the AI crawler policy fields &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/733 [<samp>(74082)</samp>](https://github.com/alchemy-run/distilled/commit/740826382)
- **cloudflare,aws**:
  - Fix stream live-input listing and zaraz workflow updates; add typed errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/862 [<samp>(bc87d)</samp>](https://github.com/alchemy-run/distilled/commit/bc87db82a)
- **core**:
  - RateLimit hint only when remaining is 0 &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/725 [<samp>(44ffd)</samp>](https://github.com/alchemy-run/distilled/commit/44ffd6567)
  - Send a raw body under its modeled Content-Type header &nbsp;-&nbsp; by **0xMilkEnjoyer**, **Benjamin Tang** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/662 [<samp>(f26ee)</samp>](https://github.com/alchemy-run/distilled/commit/f26eee597)
- **digitalocean**:
  - Accept 202 responses and type the droplet, firewall, and ssh key envelopes &nbsp;-&nbsp; by **Ricardo**, **Claude Opus 5.5** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/561 [<samp>(9041e)</samp>](https://github.com/alchemy-run/distilled/commit/9041e5041)
- **discord**:
  - Type NotFound on getGuild and getChannel &nbsp;-&nbsp; by **Patt O'Brien** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/699 [<samp>(c1eb0)</samp>](https://github.com/alchemy-run/distilled/commit/c1eb00ce5)
- **distilled-submodules**:
  - Detect Cloudflare's new truncated-markdown marker &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/726 [<samp>(c2798)</samp>](https://github.com/alchemy-run/distilled/commit/c27980c6f)
- **expo-eas**:
  - Map non-JSON error responses through the status map &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/724 [<samp>(fb457)</samp>](https://github.com/alchemy-run/distilled/commit/fb45799a5)
- **fly-io**:
  - Restore Sprites exec, checkpoint, labels, and Conflict shapes &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/857 [<samp>(83bd6)</samp>](https://github.com/alchemy-run/distilled/commit/83bd68e69)
- **gcp**:
  - Keep Dataplex unstructured data profile scans after a discovery flap &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/858 [<samp>(46d2d)</samp>](https://github.com/alchemy-run/distilled/commit/46d2d3b5d)
- **planetscale**:
  - Type invoice line-item subtotal as a string &nbsp;-&nbsp; by **Ethan Shumate** and **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/686 [<samp>(4d421)</samp>](https://github.com/alchemy-run/distilled/commit/4d4212647)
- **railway**:
  - Type missing login sessions on loginSessionConsume &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/832 [<samp>(45d4d)</samp>](https://github.com/alchemy-run/distilled/commit/45d4da4f8)
- **release**:
  - Create every GitHub release as Latest, never prerelease &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/837 [<samp>(4406d)</samp>](https://github.com/alchemy-run/distilled/commit/4406d5f9b)

### &nbsp;&nbsp;&nbsp;🏎 Performance

- **core**: Judge Smithy-model patches in memory in patches:audit &nbsp;-&nbsp; by **Michael K (Pear)** in https://github.com/alchemy-run/distilled/issues/817 [<samp>(42e59)</samp>](https://github.com/alchemy-run/distilled/commit/42e591a88)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.13...HEAD)

---

## v1.0.0-rc.13

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- Boolean-string flags nested in request bodies &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/604 [<samp>(2e625)</samp>](https://github.com/alchemy-run/distilled/commit/2e625a375)

### &nbsp;&nbsp;&nbsp;🚀 Features

- Distilled-sdk-update skill and `pnpm patches:audit` &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/644 [<samp>(24cd1)</samp>](https://github.com/alchemy-run/distilled/commit/24cd176a4)
- **acme, zerossl**:
  - ACME (RFC 8555) and ZeroSSL SDKs &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/542 [<samp>(183f9)</samp>](https://github.com/alchemy-run/distilled/commit/183f9df0a)
- **aws**:
  - Replace fast-xml-parser with Effect-native XML parser &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/611 [<samp>(02fa0)</samp>](https://github.com/alchemy-run/distilled/commit/02fa027d6)
  - Complete the credential-provider surface, one provider per file &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/639 [<samp>(85a6e)</samp>](https://github.com/alchemy-run/distilled/commit/85a6e12b8)
- **boat-dev**:
  - Add the Boat SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/620 [<samp>(aa301)</samp>](https://github.com/alchemy-run/distilled/commit/aa3015998)
- **celld**:
  - Add generated v0.6.0 SDK &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/621 [<samp>(751b3)</samp>](https://github.com/alchemy-run/distilled/commit/751b30b7f)
- **cloudflare**:
  - Type MCP server API and sync errors &nbsp;-&nbsp; by **Dillion Verma**, **Claude Fable 5.1** and **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/605 [<samp>(1fcac)</samp>](https://github.com/alchemy-run/distilled/commit/1fcac9f2c)
- **core**:
  - Match typed errors by response body and headers &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/654 [<samp>(28178)</samp>](https://github.com/alchemy-run/distilled/commit/281780d6f)
  - Opt-in strict response validation across every SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/673 [<samp>(03de3)</samp>](https://github.com/alchemy-run/distilled/commit/03de3f076)
- **core,railway**:
  - Replace GraphQL select client with Query.fn &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/638 [<samp>(4760c)</samp>](https://github.com/alchemy-run/distilled/commit/4760c9378)
  - Typed errors for Query.fn &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/674 [<samp>(89d7a)</samp>](https://github.com/alchemy-run/distilled/commit/89d7ae116)
  - Query.pages and Query.items stream Relay connections &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/675 [<samp>(b8012)</samp>](https://github.com/alchemy-run/distilled/commit/b8012cd55)
- **daytona**:
  - Add the Daytona SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/619 [<samp>(bc57e)</samp>](https://github.com/alchemy-run/distilled/commit/bc57ef7c2)
- **doppler,infisical**:
  - Type the login endpoints Alchemy's secret providers need &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/626 [<samp>(156a5)</samp>](https://github.com/alchemy-run/distilled/commit/156a5b03e)
- **fly-io**:
  - Regenerate from the 2026-09-23 spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/657 [<samp>(d9779)</samp>](https://github.com/alchemy-run/distilled/commit/d97790d09)
- **gcp**:
  - Region, Endpoint, and regional endpoint routing &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/667 [<samp>(386a0)</samp>](https://github.com/alchemy-run/distilled/commit/386a009f4)
  - Credentials carry a default region &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/668 [<samp>(8c61d)</samp>](https://github.com/alchemy-run/distilled/commit/8c61daa36)
- **neon**:
  - Support backend triggers and harden deployment contracts &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/617 [<samp>(2d172)</samp>](https://github.com/alchemy-run/distilled/commit/2d172e7dd)
- **planetscale**:
  - Regenerate from the 2026-09-22 spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/642 [<samp>(bab10)</samp>](https://github.com/alchemy-run/distilled/commit/bab10d09e)
- **stackit**:
  - Add the STACKIT Cloud SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/616 [<samp>(34d96)</samp>](https://github.com/alchemy-run/distilled/commit/34d9658f6)
- **website**:
  - Add distilled.cloud landing page and deploy stack &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/566 [<samp>(17ae4)</samp>](https://github.com/alchemy-run/distilled/commit/17ae44723)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- Upgrade Effect to 4.0.0-rc.117 &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/637 [<samp>(5358d)</samp>](https://github.com/alchemy-run/distilled/commit/5358d6602)
- Flatten tag-split SDKs off the Services namespace &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/635 [<samp>(6a286)</samp>](https://github.com/alchemy-run/distilled/commit/6a2867667)
- Upgrade Effect to 4.0.0-rc.118 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/679 [<samp>(1f1e8)</samp>](https://github.com/alchemy-run/distilled/commit/1f1e8a72d)
- **aws**:
  - Drop @smithy/shared-ini-file-loader, @smithy/util-base64 and @aws-sdk/types &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/609 [<samp>(8cc1a)</samp>](https://github.com/alchemy-run/distilled/commit/8cc1a3670)
  - Support S3 version selection and metadata headers &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/627 [<samp>(71455)</samp>](https://github.com/alchemy-run/distilled/commit/71455a8c2)
  - Classify unstructured REST-XML server errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/630 [<samp>(035bb)</samp>](https://github.com/alchemy-run/distilled/commit/035bb2eff)
  - **ec2**:
    - Type missing rule errors on modification &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/623 [<samp>(47cc1)</samp>](https://github.com/alchemy-run/distilled/commit/47cc1ac64)
    - Type Client VPN lifecycle errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/624 [<samp>(54100)</samp>](https://github.com/alchemy-run/distilled/commit/541008479)
- **aws,cloudflare**:
  - Type Workers preview conflict and Deadline UpdateQueue conflict &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/683 [<samp>(1f4a6)</samp>](https://github.com/alchemy-run/distilled/commit/1f4a62973)
- **cloudflare**:
  - Type queue readiness and migration errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/625 [<samp>(94049)</samp>](https://github.com/alchemy-run/distilled/commit/9404949f0)
  - Type missing DNS record errors &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/648 [<samp>(75306)</samp>](https://github.com/alchemy-run/distilled/commit/753064a04)
  - Correct Workers-for-Platforms upload metadata &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/649 [<samp>(bf909)</samp>](https://github.com/alchemy-run/distilled/commit/bf909babc)
- **core**:
  - GraphQL nullability, nullable inputs, and object Query.map &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/676 [<samp>(ceb70)</samp>](https://github.com/alchemy-run/distilled/commit/ceb704860)
- **fly-io**:
  - Type attached volume deletion errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/618 [<samp>(6acb5)</samp>](https://github.com/alchemy-run/distilled/commit/6acb5f13f)
  - Correct Machine lease and lifecycle contracts &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/628 [<samp>(6caf1)</samp>](https://github.com/alchemy-run/distilled/commit/6caf1c02c)
  - Expose IP assignment network and type NetworkNotFound &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/646 [<samp>(0e76a)</samp>](https://github.com/alchemy-run/distilled/commit/0e76a9abd)
- **gcp**:
  - Type HTTP 501 on Agent Engine sandboxes and workerPools.list &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/656 [<samp>(14d93)</samp>](https://github.com/alchemy-run/distilled/commit/14d9302b7)
  - Type disabled Secret Manager version access &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/665 [<samp>(9afd7)</samp>](https://github.com/alchemy-run/distilled/commit/9afd718ea)
  - No environment variables for the default region &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/669 [<samp>(6b83c)</samp>](https://github.com/alchemy-run/distilled/commit/6b83c9643)
  - Typed errors from alchemy live binding tests &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/678 [<samp>(6b1ad)</samp>](https://github.com/alchemy-run/distilled/commit/6b1ad0762)
  - Typed errors from alchemy's full GCP suite run &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/680 [<samp>(dc82d)</samp>](https://github.com/alchemy-run/distilled/commit/dc82d5334)
  - Type the Kafka schema-registry missing-parent error &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/681 [<samp>(94c64)</samp>](https://github.com/alchemy-run/distilled/commit/94c64d789)
- **neon**:
  - Declare createProjectBranch conflict responses &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/631 [<samp>(b00de)</samp>](https://github.com/alchemy-run/distilled/commit/b00de41fe)
- **website**:
  - Correct homepage code snippets, morph, and copy &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/645 [<samp>(1856c)</samp>](https://github.com/alchemy-run/distilled/commit/1856cd7a1)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.12...HEAD)

---

## v1.0.0-rc.12

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **aws,fly-io**: Harden provisioning and token minting &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/615 [<samp>(6287a)</samp>](https://github.com/alchemy-run/distilled/commit/6287ae25c)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.11...HEAD)

---

## v1.0.0-rc.11

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- **prisma**: Rename SDK package to prisma &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/612 [<samp>(47daf)</samp>](https://github.com/alchemy-run/distilled/commit/47daffa3b)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **aws**:
  - **rds**: Type engine-version parameter errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/613 [<samp>(f5ecf)</samp>](https://github.com/alchemy-run/distilled/commit/f5ecf4dd8)
- **prisma**:
  - Type Prisma lifecycle and Hyperdrive origin errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/610 [<samp>(2a62c)</samp>](https://github.com/alchemy-run/distilled/commit/2a62c5175)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.10...HEAD)

---

## v1.0.0-rc.10

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- **cloudflare**: Restore configuration wrapper on Containers create &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/602 [<samp>(97695)</samp>](https://github.com/alchemy-run/distilled/commit/9769566e8)
- **railway**: Expose only the native GraphQL client &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/588 [<samp>(c5b83)</samp>](https://github.com/alchemy-run/distilled/commit/c5b839daa)

### &nbsp;&nbsp;&nbsp;🚀 Features

- **aws**:
  - Replace aws4fetch with Effect-native SigV4 signer &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/577 [<samp>(e8f6a)</samp>](https://github.com/alchemy-run/distilled/commit/e8f6a7c4f)
  - Inline crc32 fallback &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/582 [<samp>(2754d)</samp>](https://github.com/alchemy-run/distilled/commit/2754dd726)
  - Effect-native credential providers &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/587 [<samp>(ee6b0)</samp>](https://github.com/alchemy-run/distilled/commit/ee6b0d84d)
- **cloudflare**:
  - Worker Previews API and custom-domain previews_enabled &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/576 [<samp>(fb98d)</samp>](https://github.com/alchemy-run/distilled/commit/fb98d73bd)
  - Read specs from spec-mirror-cloudflare &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/595 [<samp>(95590)</samp>](https://github.com/alchemy-run/distilled/commit/955901612)
  - CreateUserSchema validationEnabled takes a boolean &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/599 [<samp>(36f9f)</samp>](https://github.com/alchemy-run/distilled/commit/36f9fd60e)
- **codegen**:
  - Boolean-string request members become booleans everywhere &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/600 [<samp>(95464)</samp>](https://github.com/alchemy-run/distilled/commit/95464cc03)
- **railway**:
  - Add selective Effect GraphQL code generation &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/580 [<samp>(de878)</samp>](https://github.com/alchemy-run/distilled/commit/de8784849)
  - Refresh sandbox schema and type lifecycle errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/607 [<samp>(41c91)</samp>](https://github.com/alchemy-run/distilled/commit/41c91dbd4)
- **s2**:
  - Add the S2 (s2.dev) SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/591 [<samp>(fb5ef)</samp>](https://github.com/alchemy-run/distilled/commit/fb5efddd3)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- Remove invalid PURE annotations &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/558 [<samp>(17029)</samp>](https://github.com/alchemy-run/distilled/commit/17029f4fe)
- **aws**:
  - **ec2**: Type security group rule mutation errors &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/608 [<samp>(96aa9)</samp>](https://github.com/alchemy-run/distilled/commit/96aa9a695)
- **cloudflare**:
  - Reshape Containers create payload to live API &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/594 [<samp>(2713e)</samp>](https://github.com/alchemy-run/distilled/commit/2713e32ae)
  - Drop bad validationEnabled member from createUserSchema patch &nbsp;-&nbsp; by **Michael K** and **manager** in https://github.com/alchemy-run/distilled/issues/596 [<samp>(ae494)</samp>](https://github.com/alchemy-run/distilled/commit/ae494cac6)
  - Drop patch adds the docs now cover (pages, r2) &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/597 [<samp>(24ef3)</samp>](https://github.com/alchemy-run/distilled/commit/24ef3f7f8)
  - Stop the converter splitting type names that end in "or" &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/603 [<samp>(fce95)</samp>](https://github.com/alchemy-run/distilled/commit/fce951d4e)
  - Type empty-zone snippet rule deletion errors &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/606 [<samp>(a788b)</samp>](https://github.com/alchemy-run/distilled/commit/a788b889e)
- **core**:
  - Preserve nullable OpenAPI collection values &nbsp;-&nbsp; by **Rahul Mishra** in https://github.com/alchemy-run/distilled/issues/584 [<samp>(27c58)</samp>](https://github.com/alchemy-run/distilled/commit/27c5845e3)
- **deps**:
  - Update to effect 4.0.0-rc.113 &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/575 [<samp>(8ceed)</samp>](https://github.com/alchemy-run/distilled/commit/8ceedc104)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.9...HEAD)

---

## v1.0.0-rc.9

### &nbsp;&nbsp;&nbsp;🚀 Features

- Regenerate every SDK from the spec mirrors &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/480 [<samp>(6a9f0)</samp>](https://github.com/alchemy-run/distilled/commit/6a9f07851)
- **adyen**:
  - Add the Adyen SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/485 [<samp>(8b86d)</samp>](https://github.com/alchemy-run/distilled/commit/8b86d3cd7)
- **apache-superset**:
  - Add the Apache Superset SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/499 [<samp>(f241e)</samp>](https://github.com/alchemy-run/distilled/commit/f241e9a85)
- **archil**:
  - Add the Archil SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/500 [<samp>(88bca)</samp>](https://github.com/alchemy-run/distilled/commit/88bca1e6f)
- **argocd**:
  - Add the Argo CD SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/501 [<samp>(38518)</samp>](https://github.com/alchemy-run/distilled/commit/38518402e)
- **auth0**:
  - Add the Auth0 SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/492 [<samp>(e16e5)</samp>](https://github.com/alchemy-run/distilled/commit/e16e5e347)
- **chronosphere**:
  - Add the Chronosphere SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/502 [<samp>(f6d0c)</samp>](https://github.com/alchemy-run/distilled/commit/f6d0c8a97)
- **clerk**:
  - Add the Clerk SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/493 [<samp>(9f009)</samp>](https://github.com/alchemy-run/distilled/commit/9f00959b1)
- **codegen**:
  - Convert-time patches for every dialect, verbNoun by default &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/545 [<samp>(edc10)</samp>](https://github.com/alchemy-run/distilled/commit/edc107786)
  - Name operations from the route when the operationId is mechanical &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/548 [<samp>(7d2d8)</samp>](https://github.com/alchemy-run/distilled/commit/7d2d8f252)
  - Drop a redundant Swagger tag prefix from operation ids &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/549 [<samp>(fd544)</samp>](https://github.com/alchemy-run/distilled/commit/fd5440280)
- **coolify**:
  - Add the Coolify SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/486 [<samp>(285ea)</samp>](https://github.com/alchemy-run/distilled/commit/285ea7ff8)
- **customerio**:
  - Add the Customer.io SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/503 [<samp>(7b209)</samp>](https://github.com/alchemy-run/distilled/commit/7b209b176)
- **datadog**:
  - Add the Datadog SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/504 [<samp>(078c3)</samp>](https://github.com/alchemy-run/distilled/commit/078c34ea9)
- **digitalocean**:
  - Add the DigitalOcean SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/487 [<samp>(d4fd5)</samp>](https://github.com/alchemy-run/distilled/commit/d4fd55b4b)
- **docker**:
  - Add the Docker Engine SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/505 [<samp>(9dbec)</samp>](https://github.com/alchemy-run/distilled/commit/9dbecab50)
- **doppler**:
  - Add the Doppler SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/506 [<samp>(5cfc1)</samp>](https://github.com/alchemy-run/distilled/commit/5cfc1285e)
- **elasticsearch**:
  - Add the Elasticsearch SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/507 [<samp>(ce8cb)</samp>](https://github.com/alchemy-run/distilled/commit/ce8cb84bd)
- **forgejo**:
  - Add the Forgejo SDK &nbsp;-&nbsp; by **Michael K** and **Wyatt Johnson** in https://github.com/alchemy-run/distilled/issues/550 [<samp>(59272)</samp>](https://github.com/alchemy-run/distilled/commit/592725d38)
- **google-workspace**:
  - Add the Google Workspace SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/508 [<samp>(4a0e8)</samp>](https://github.com/alchemy-run/distilled/commit/4a0e8bba7)
- **grafana**:
  - Add the Grafana SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/494 [<samp>(6c27a)</samp>](https://github.com/alchemy-run/distilled/commit/6c27a941d)
- **growthbook**:
  - Add the GrowthBook SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/509 [<samp>(161b6)</samp>](https://github.com/alchemy-run/distilled/commit/161b6bcad)
- **gusto**:
  - Add the Gusto SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/510 [<samp>(733a0)</samp>](https://github.com/alchemy-run/distilled/commit/733a0d75b)
- **hetzner**:
  - PrimaryIpLimitExceeded &nbsp;-&nbsp; by **Sam Goodwin** [<samp>(cb11c)</samp>](https://github.com/alchemy-run/distilled/commit/cb11c5bf1)
- **hostinger**:
  - Add the Hostinger SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/511 [<samp>(4674d)</samp>](https://github.com/alchemy-run/distilled/commit/4674db687)
- **infisical**:
  - Add the Infisical SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/512 [<samp>(cd89b)</samp>](https://github.com/alchemy-run/distilled/commit/cd89ba837)
- **inngest**:
  - Add the Inngest SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/513 [<samp>(0c952)</samp>](https://github.com/alchemy-run/distilled/commit/0c95221e7)
- **intercom**:
  - Add the Intercom SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/514 [<samp>(eb920)</samp>](https://github.com/alchemy-run/distilled/commit/eb9203d37)
- **launchdarkly**:
  - Add the LaunchDarkly SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/515 [<samp>(9b45c)</samp>](https://github.com/alchemy-run/distilled/commit/9b45ca182)
- **meilisearch**:
  - Add the Meilisearch SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/516 [<samp>(5475b)</samp>](https://github.com/alchemy-run/distilled/commit/5475b2cfa)
- **mercury**:
  - Add the Mercury SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/517 [<samp>(bf5dd)</samp>](https://github.com/alchemy-run/distilled/commit/bf5dda2e5)
- **metabase**:
  - Add the Metabase SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/518 [<samp>(b72f4)</samp>](https://github.com/alchemy-run/distilled/commit/b72f4fed7)
- **modal**:
  - Add the Modal SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/483 [<samp>(cc93b)</samp>](https://github.com/alchemy-run/distilled/commit/cc93bf364)
- **modrinth**:
  - Add the Modrinth SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/532 [<samp>(a1ae9)</samp>](https://github.com/alchemy-run/distilled/commit/a1ae95611)
- **okta**:
  - Add the Okta SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/495 [<samp>(de23f)</samp>](https://github.com/alchemy-run/distilled/commit/de23fd76d)
- **onepassword**:
  - Add the 1Password SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/519 [<samp>(2d3a3)</samp>](https://github.com/alchemy-run/distilled/commit/2d3a33637)
- **opencode**:
  - Add the OpenCode SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/520 [<samp>(4ada7)</samp>](https://github.com/alchemy-run/distilled/commit/4ada7b1f6)
- **ovh**:
  - Add the OVH SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/521 [<samp>(417d0)</samp>](https://github.com/alchemy-run/distilled/commit/417d0ebd7)
- **paypal**:
  - Add the PayPal SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/488 [<samp>(96f31)</samp>](https://github.com/alchemy-run/distilled/commit/96f318d37)
- **plaid**:
  - Add the Plaid SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/489 [<samp>(772af)</samp>](https://github.com/alchemy-run/distilled/commit/772afcd62)
- **polar**:
  - Add the Polar SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/484 [<samp>(582ca)</samp>](https://github.com/alchemy-run/distilled/commit/582cae06d)
- **porkbun**:
  - Add the Porkbun SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/496 [<samp>(f3ab6)</samp>](https://github.com/alchemy-run/distilled/commit/f3ab6378f)
- **redis-cloud**:
  - Add the Redis Cloud SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/490 [<samp>(05b23)</samp>](https://github.com/alchemy-run/distilled/commit/05b23d8ce)
- **remote**:
  - Add the Remote.com SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/522 [<samp>(10709)</samp>](https://github.com/alchemy-run/distilled/commit/107093139)
- **render**:
  - Add the Render SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/556 [<samp>(b3dcc)</samp>](https://github.com/alchemy-run/distilled/commit/b3dcc9d1a)
- **resend**:
  - Add the Resend SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/497 [<samp>(afd76)</samp>](https://github.com/alchemy-run/distilled/commit/afd76fa50)
- **sentry**:
  - Add the Sentry SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/524 [<samp>(4a148)</samp>](https://github.com/alchemy-run/distilled/commit/4a148e712)
- **slack**:
  - Add the Slack Web API SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/551 [<samp>(3082a)</samp>](https://github.com/alchemy-run/distilled/commit/3082a3172)
- **spacetimedb**:
  - Add the SpacetimeDB SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/533 [<samp>(38ee3)</samp>](https://github.com/alchemy-run/distilled/commit/38ee39103)
- **squarespace**:
  - Add the Squarespace SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/525 [<samp>(2d417)</samp>](https://github.com/alchemy-run/distilled/commit/2d4172d89)
- **stacks**:
  - Manage the spec mirrors and the monorepo's own credentials &nbsp;-&nbsp; by **Michael K** and **Claude Opus 5 (1M context)** in https://github.com/alchemy-run/distilled/issues/445 [<samp>(8d93a)</samp>](https://github.com/alchemy-run/distilled/commit/8d93acde9)
- **stripe**:
  - Type DeleteProduct ProductHasPrices error &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/570 [<samp>(2a703)</samp>](https://github.com/alchemy-run/distilled/commit/2a703954c)
- **surrealdb**:
  - Add the SurrealDB SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/498 [<samp>(51edb)</samp>](https://github.com/alchemy-run/distilled/commit/51edbff06)
- **temporal**:
  - Add the Temporal SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/526 [<samp>(48537)</samp>](https://github.com/alchemy-run/distilled/commit/485376821)
- **trigger-dev**:
  - Add the Trigger.dev SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/527 [<samp>(48e5c)</samp>](https://github.com/alchemy-run/distilled/commit/48e5c3c88)
- **turbopuffer**:
  - Add the Turbopuffer SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/528 [<samp>(70f98)</samp>](https://github.com/alchemy-run/distilled/commit/70f980094)
- **unkey**:
  - Add the Unkey SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/529 [<samp>(79e62)</samp>](https://github.com/alchemy-run/distilled/commit/79e625385)
- **vanta**:
  - Add the Vanta SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/530 [<samp>(0fc7b)</samp>](https://github.com/alchemy-run/distilled/commit/0fc7beeeb)
- **whop**:
  - Add the Whop SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/479 [<samp>(9c565)</samp>](https://github.com/alchemy-run/distilled/commit/9c5658976)
- **xata**:
  - Add the Xata SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/491 [<samp>(76797)</samp>](https://github.com/alchemy-run/distilled/commit/767975070)
- **zendesk**:
  - Add the Zendesk SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/531 [<samp>(3c978)</samp>](https://github.com/alchemy-run/distilled/commit/3c9782409)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **aws**:
  - Key the SSO role-credentials cache on account and role &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/568 [<samp>(2035e)</samp>](https://github.com/alchemy-run/distilled/commit/2035e129d)
- **codegen**:
  - `index` is a noun inside a camel id; getIndexInfo, queryIndex, listRules &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/563 [<samp>(9572a)</samp>](https://github.com/alchemy-run/distilled/commit/9572af33b)
- **fly-io**:
  - Machines base URL is the host; the routes carry /v1 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/564 [<samp>(c7b11)</samp>](https://github.com/alchemy-run/distilled/commit/c7b11bc6b)
- **gcp**:
  - Type IAM service-account create quota as ServiceAccountQuotaExceeded &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/571 [<samp>(af261)</samp>](https://github.com/alchemy-run/distilled/commit/af2615f88)
  - Add GcpUserAccessBinding.restrictedClientApplications &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/572 [<samp>(255e9)</samp>](https://github.com/alchemy-run/distilled/commit/255e9f53c)
- **railway**:
  - Drop platformFeatureFlags and supportTierOverride &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/562 [<samp>(78a93)</samp>](https://github.com/alchemy-run/distilled/commit/78a93045e)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.8...HEAD)

---

## v1.0.0-rc.8

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- Upgrade to effect rc 112 &nbsp;-&nbsp; by **Sam Goodwin** [<samp>(809f3)</samp>](https://github.com/alchemy-run/distilled/commit/809f3d85e)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.7...HEAD)

---

## v1.0.0-rc.7

### &nbsp;&nbsp;&nbsp;🚀 Features

- **cloudflare**:
  - **email_routing**: Type WorkerScriptNotFound on rule writes &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/476 [<samp>(57e90)</samp>](https://github.com/alchemy-run/distilled/commit/57e9053f5)
- **fly-io,hetzner,railway**:
  - MachineIdentity, tagged createServer errors, slim GraphQL &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/477 [<samp>(e7f12)</samp>](https://github.com/alchemy-run/distilled/commit/e7f12dd80)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **cloudflare**: Unwrap single-type envelope wrappers in spec conversion &nbsp;-&nbsp; by **Rahul Mishra** and **Claude Fable 5** in https://github.com/alchemy-run/distilled/issues/473 [<samp>(8a55e)</samp>](https://github.com/alchemy-run/distilled/commit/8a55e2b13)
- **deps**: Update to effect 4.0.0-rc.111 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/474 [<samp>(651cd)</samp>](https://github.com/alchemy-run/distilled/commit/651cde92e)
- **railway**: SDK DX, tcpProxyCreate, and error tags for alchemy &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/472 [<samp>(db3a1)</samp>](https://github.com/alchemy-run/distilled/commit/db3a1b539)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.6...HEAD)

---

## v1.0.0-rc.6

### &nbsp;&nbsp;&nbsp;🚀 Features

- **fly-io**: Machines patches plus Sprites, MPG, and GraphQL add-ons &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/466 [<samp>(e9427)</samp>](https://github.com/alchemy-run/distilled/commit/e9427740c)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **fly-io**: Deploy-token response and base64 PetSem payloads &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/471 [<samp>(182d3)</samp>](https://github.com/alchemy-run/distilled/commit/182d343e5)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.5...HEAD)

---

## v1.0.0-rc.5

### &nbsp;&nbsp;&nbsp;🚀 Features

- **aws**: Endpoint.fromEnv — resolve the AWS_ENDPOINT_URL override &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/451 [<samp>(45e3d)</samp>](https://github.com/alchemy-run/distilled/commit/45e3d861f)
- **hetzner**: Add the Hetzner Cloud SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/464 [<samp>(5fa46)</samp>](https://github.com/alchemy-run/distilled/commit/5fa4677b4)
- **huggingface**: Add the Hugging Face Hub API SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/449 [<samp>(4916c)</samp>](https://github.com/alchemy-run/distilled/commit/4916c3c61)
- **vercel**: Add the Vercel REST SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/446 [<samp>(05b44)</samp>](https://github.com/alchemy-run/distilled/commit/05b444fa8)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **aws**:
  - **cloudwatch**: Type UnsupportedOperation on describeInsightRules &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/450 [<samp>(e2f14)</samp>](https://github.com/alchemy-run/distilled/commit/e2f141df6)
- **cloudflare**:
  - **r2**:
    - Type the non-empty bucket rejection on deleteBucket &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/462 [<samp>(34ba2)</samp>](https://github.com/alchemy-run/distilled/commit/34ba21a5a)
    - Type the object-plane missing-bucket / missing-key rejections &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/463 [<samp>(f1218)</samp>](https://github.com/alchemy-run/distilled/commit/f1218aa53)
  - **zero_trust**:
    - Access application typed errors + inline policies on self-hosted apps &nbsp;-&nbsp; by **Michael K**, **Maximilian Schwarzmüller** and **sam** in https://github.com/alchemy-run/distilled/issues/460 [<samp>(9c978)</samp>](https://github.com/alchemy-run/distilled/commit/9c9789ee9)
- **core,aws**:
  - Honor per-call context overrides in yield-first ops; parse X-Amz-Errortype &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/467 [<samp>(8fce7)</samp>](https://github.com/alchemy-run/distilled/commit/8fce771ec)
- **deps**:
  - Update to effect 4.0.0-rc.110 &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/459 [<samp>(2627d)</samp>](https://github.com/alchemy-run/distilled/commit/2627ddaf9)
- **hetzner**:
  - Type errors and schema gaps for alchemy &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/465 [<samp>(e70eb)</samp>](https://github.com/alchemy-run/distilled/commit/e70eb61de)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.4...v1.0.0-rc.5)

---

## v1.0.0-rc.4

### &nbsp;&nbsp;&nbsp;🚨 Breaking Changes

- **deps**: Update to effect 4.0.0-beta.104 &nbsp;-&nbsp; by **Michael K** [<samp>(9fe73)</samp>](https://github.com/alchemy-run/distilled/commit/9fe73ad02)

### &nbsp;&nbsp;&nbsp;🚀 Features

- **discord**: Add the Discord HTTP API v10 SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/434 [<samp>(06fb0)</samp>](https://github.com/alchemy-run/distilled/commit/06fb03036)
- **github**: Add the GitHub REST SDK &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/435 [<samp>(280d0)</samp>](https://github.com/alchemy-run/distilled/commit/280d0a741)
- **railway**: Add the Railway SDK on shared GraphQL→Smithy tooling &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/438 [<samp>(27cd2)</samp>](https://github.com/alchemy-run/distilled/commit/27cd2f886)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **cloudflare**:
  - **queues**:
    - Type deleteQueue 11005 + surface producer scriptName &nbsp;-&nbsp; by **Sam Goodwin** in https://github.com/alchemy-run/distilled/issues/432 [<samp>(6b15a)</samp>](https://github.com/alchemy-run/distilled/commit/6b15a47e9)
    - Regenerate for the effect-105 generator surface &nbsp;-&nbsp; by **Sam Goodwin** in https://github.com/alchemy-run/distilled/issues/433 [<samp>(545b2)</samp>](https://github.com/alchemy-run/distilled/commit/545b26012)
  - **zero-trust**:
    - Type Access exclude/require rules like include &nbsp;-&nbsp; by **Sam Goodwin** in https://github.com/alchemy-run/distilled/issues/430 [<samp>(d784f)</samp>](https://github.com/alchemy-run/distilled/commit/d784fd034)
- **core**:
  - Send a body on GET when the schema declares one &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/429 [<samp>(26852)</samp>](https://github.com/alchemy-run/distilled/commit/26852f05d)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.3...HEAD)

---

## v1.0.0-rc.3

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **cloudflare**:
  - Read union arm keys the docs state inline &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/424 [<samp>(26cfb)</samp>](https://github.com/alchemy-run/distilled/commit/26cfb3e6b)
  - Declare each error once per resource, not per operation &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/428 [<samp>(9cc96)</samp>](https://github.com/alchemy-run/distilled/commit/9cc967140)
- **packages**:
  - Effect is a peer, platform-bun is dev-only &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/425 [<samp>(0f46a)</samp>](https://github.com/alchemy-run/distilled/commit/0f46afa17)

### &nbsp;&nbsp;&nbsp;🏎 Performance

- Cut the cloudflare package from 94 MB to 75 MB &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/427 [<samp>(f7153)</samp>](https://github.com/alchemy-run/distilled/commit/f71532e05)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.2...HEAD)

---

## v1.0.0-rc.2

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **release**: Ship lib from the packages that never published &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/423 [<samp>(87ea4)</samp>](https://github.com/alchemy-run/distilled/commit/87ea4dda0)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v1.0.0-rc.1...HEAD)

---

## v1.0.0-rc.1

### &nbsp;&nbsp;&nbsp;🚀 Features

- Refactor to use single Smithy pipeline and re-write all SDKs &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/390 [<samp>(c7395)</samp>](https://github.com/alchemy-run/distilled/commit/c73953df0)
- Point worker export condition at src .ts &nbsp;-&nbsp; by **sam** [<samp>(338c5)</samp>](https://github.com/alchemy-run/distilled/commit/338c5fab5)
- **aws**:
  - Generate simpledb from a manual spec &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/401 [<samp>(d5500)</samp>](https://github.com/alchemy-run/distilled/commit/d55002ca3)
  - Make Region optional, defaulting to the authenticated one &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/409 [<samp>(26b99)</samp>](https://github.com/alchemy-run/distilled/commit/26b9901a0)
- **cloudflare**:
  - Restore the two missing edge-preview routes + catch the class of gap that hid them &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/400 [<samp>(21f57)</samp>](https://github.com/alchemy-run/distilled/commit/21f57e5c6)
  - Workerd export condition resolves from src &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/418 [<samp>(0c91c)</samp>](https://github.com/alchemy-run/distilled/commit/0c91c17fd)
  - **workers**:
    - Stream binding kind on script-upload metadata &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/397 [<samp>(8d4ce)</samp>](https://github.com/alchemy-run/distilled/commit/8d4ced3f8)
    - Streaming_tail_consumers on script-upload metadata &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/398 [<samp>(d9c54)</samp>](https://github.com/alchemy-run/distilled/commit/d9c542cbc)
- **codegen**:
  - Let any model give an error a category &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/413 [<samp>(2a544)</samp>](https://github.com/alchemy-run/distilled/commit/2a54440c0)

### &nbsp;&nbsp;&nbsp;🐞 Bug Fixes

- **aws**:
  - Make `message` the canonical field on every error class &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/407 [<samp>(6ae24)</samp>](https://github.com/alchemy-run/distilled/commit/6ae24a0f1)
  - **scheduler**: Type ExecutionRoleNotAssumable on create/updateSchedule &nbsp;-&nbsp; by **sam** and **Claude Fable 5** [<samp>(f396b)</samp>](https://github.com/alchemy-run/distilled/commit/f396b012b)
- **cloudflare**:
  - Correct getCrawl's response schema &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/410 [<samp>(5d24b)</samp>](https://github.com/alchemy-run/distilled/commit/5d24b25ca)
  - **turnstile**: Tag a bare 404 as WidgetNotFound &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/402 [<samp>(d3a40)</samp>](https://github.com/alchemy-run/distilled/commit/d3a4017ff)
  - **workers**: Type WorkerHasNoVersions on getScript &nbsp;-&nbsp; by **sam** in https://github.com/alchemy-run/distilled/issues/414 [<samp>(1c7e3)</samp>](https://github.com/alchemy-run/distilled/commit/1c7e3d293)
- **codegen**:
  - PURE-mark generated error classes so they tree-shake &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/403 [<samp>(7822b)</samp>](https://github.com/alchemy-run/distilled/commit/7822b37f8)
  - Give `.items()` a real element type &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/404 [<samp>(c5e3b)</samp>](https://github.com/alchemy-run/distilled/commit/c5e3b2b48)
  - Stop a filtered generate from truncating the barrel &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/411 [<samp>(a9dc4)</samp>](https://github.com/alchemy-run/distilled/commit/a9dc4fbfd)
- **core**:
  - Keep `.pages`/`.items` on a yielded paginated operation &nbsp;-&nbsp; by **Michael K** in https://github.com/alchemy-run/distilled/issues/405 [<samp>(dc4a1)</samp>](https://github.com/alchemy-run/distilled/commit/dc4a159ed)

##### &nbsp;&nbsp;&nbsp;&nbsp;[View changes on GitHub](https://github.com/alchemy-run/distilled/compare/v0.30.3...HEAD)

---

