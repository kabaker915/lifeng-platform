import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ExternalLink, ShieldCheck } from 'lucide-react';

interface PracticeSite {
  name: string;
  url: string;
  what: string;
  fit: string;
  lang: string;
  price: string;
}

const SITES: PracticeSite[] = [
  {
    name: 'PortSwigger Web Security Academy',
    url: 'https://portswigger.net/web-security',
    what: 'Burp Suite 官方免费课程，每个 Web 漏洞都有讲解与在线实验。',
    fit: '想系统练 Web 的同学',
    lang: '英文',
    price: '完全免费',
  },
  {
    name: 'PicoCTF',
    url: 'https://picoctf.org',
    what: '面向学生的入门 CTF，题目分方向、带提示，适合第一次比赛。',
    fit: '零基础到入门',
    lang: '英文',
    price: '免费',
  },
  {
    name: 'OverTheWire',
    url: 'https://overthewire.org/wargames',
    what: '通过 SSH 闯关练 Linux、Shell 与基础安全，Bandit 很适合打地基。',
    fit: '补 Linux 与命令行',
    lang: '英文',
    price: '免费',
  },
  {
    name: 'pwn.college',
    url: 'https://pwn.college',
    what: '系统化的二进制、内存与系统安全课程与挑战。',
    fit: '想深入底层与 PWN',
    lang: '英文',
    price: '免费',
  },
  {
    name: 'CryptoHack',
    url: 'https://cryptohack.org',
    what: '专门练密码学的闯关站，从编码到 RSA、椭圆曲线。',
    fit: '补密码学短板',
    lang: '英文',
    price: '免费',
  },
  {
    name: 'CTFHub',
    url: 'https://www.ctfhub.com',
    what: '按技能树组织的中文 CTF 练习平台，包含 Web、信息泄露、注入等环境。',
    fit: '中文入门与巩固',
    lang: '中文',
    price: '部分免费',
  },
  {
    name: 'BUUCTF',
    url: 'https://buuoj.cn',
    what: '收录大量历届赛事真题，题目量大，适合备赛与见识题型。',
    fit: '想刷真题',
    lang: '中文',
    price: '免费',
  },
  {
    name: '攻防世界 XCTF',
    url: 'https://adworld.xctf.org.cn',
    what: '国内 XCTF 练习平台，覆盖 Web、Misc、Crypto 等方向。',
    fit: '中文刷题与比赛热身',
    lang: '中文',
    price: '免费',
  },
  {
    name: 'TryHackMe',
    url: 'https://tryhackme.com',
    what: '引导式房间，边讲边做，适合第一次接触靶机的同学。',
    fit: '完全新手',
    lang: '英文',
    price: '部分免费',
  },
  {
    name: 'Hack The Box',
    url: 'https://www.hackthebox.com',
    what: '接近真实的靶机与挑战，难度梯度大，适合进阶。',
    fit: '有基础后进阶',
    lang: '英文',
    price: '部分免费',
  },
  {
    name: 'VulnHub',
    url: 'https://www.vulnhub.com',
    what: '可下载到本地的漏洞虚拟机，自己搭环境，离线练习。',
    fit: '想练完整渗透流程',
    lang: '英文',
    price: '免费',
  },
  {
    name: 'OWASP Juice Shop',
    url: 'https://owasp.org/www-project-juice-shop/',
    what: '故意留洞的现代 Web 商城，覆盖 OWASP Top 10，可本地部署。',
    fit: '练 Web 与代码理解',
    lang: '英文',
    price: '免费',
  },
  {
    name: 'LetsDefend',
    url: 'https://letsdefend.io',
    what: '蓝队 SOC 模拟，告警研判、日志分析与应急演练。',
    fit: '想做安全运营',
    lang: '英文',
    price: '部分免费',
  },
  {
    name: 'CTFtime',
    url: 'https://ctftime.org',
    what: '全球 CTF 赛事日历与队伍信息，找比赛用。',
    fit: '准备参赛',
    lang: '英文',
    price: '免费',
  },
];

export function Letter() {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const timer = window.setTimeout(() => {
      const target = document.getElementById(id);
      if (!target) return;
      const top = target.getBoundingClientRect().top + window.scrollY - 86;
      window.scrollTo({ top, behavior: 'auto' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  return (
    <div className="note-page letter-page">
      <Link to="/" className="back-link">作战台</Link>

      <div className="note-layout">
        <article className="paper letter-paper">
          <header className="paper-head">
            <span className="paper-kicker mono">A LETTER · 写在开课前</span>
            <h1>致每一位想认真学习网络安全的同学</h1>
            <p className="paper-summary">
              这不是一份课程广告，也不是「三个月成为黑客」的承诺。它只是一封说明信：学安全为什么先学法规，
              我为什么做砺锋，它能给你什么，不能给你什么，以及当你觉得题目不够时，该去哪里继续练。
            </p>
            <div className="paper-meta mono">
              <span>2026 年 11 月 29 日</span>
              <span>砺锋维护者</span>
              <span>约 10 分钟</span>
            </div>
          </header>

          <div className="letter-body">
            <section id="why">
              <h2>一、先说一句实话</h2>
              <p>
                网络安全不缺「速成」和「黑客梦」，缺的是愿意把基础打牢、把边界守住的人。
                你点开这封信，说明你不是只想看几个炫技视频，而是想真的学会。
                这件事值得被认真对待，也值得慢慢来。
              </p>
              <p>
                我见过太多同学卡在同一个地方：资料收藏了一堆，却不知道先学哪个；
                跟着教程敲了一遍，换个场景就不会；想动手练，又找不到安全的靶场。
                更危险的是，有人把「技术好奇」变成了「越界试探」，最后付出不该付的代价。
              </p>
            </section>

            <section id="law">
              <h2>二、第一步不是工具，是法规</h2>
              <p>
                很多人学安全的第一反应是装工具、找靶场。但在中国境内，第一件事应该是知道红线在哪里：
                未经授权访问、获取数据、控制或破坏系统，不只是「违规」，可能直接触犯刑法。
                技术可以慢慢学，边界必须先清楚。
              </p>
              <div className="letter-law">
                <div className="letter-law-item">
                  <strong>《网络安全法》</strong>
                  <span>
                    现行版本为 2025 年修正、2026 年 1 月 1 日起施行。不得从事非法侵入他人网络、
                    干扰网络正常功能、窃取网络数据等危害网络安全的活动。
                  </span>
                </div>
                <div className="letter-law-item">
                  <strong>《数据安全法》</strong>
                  <span>
                    以合法、正当的方式处理数据，不得窃取或以其他非法方式获取数据；
                    重要数据与核心数据有更严格的保护要求。
                  </span>
                </div>
                <div className="letter-law-item">
                  <strong>《个人信息保护法》</strong>
                  <span>
                    处理个人信息要遵循最小必要、告知同意等原则。测试中遇到个人信息，
                    不收集、不导出、不传播。
                  </span>
                </div>
                <div className="letter-law-item">
                  <strong>《刑法》第 285 / 286 条</strong>
                  <span>
                    非法侵入计算机信息系统、非法获取数据、非法控制或破坏系统，可能构成犯罪；
                    提供专门工具、帮助他人实施相关犯罪也可能被追责。
                  </span>
                </div>
                <div className="letter-law-item">
                  <strong>配套法规</strong>
                  <span>
                    《网络数据安全管理条例》《关键信息基础设施安全保护条例》等，
                    对数据处理与关键信息基础设施保护提出更具体的要求。
                  </span>
                </div>
              </div>
              <div className="letter-quote">
                <ShieldCheck size={16} />
                <p>
                  学安全的第一个动作不是扫描，而是确认授权：资产范围、时间窗、禁止动作、应急联系人，
                  四项都写清楚。没有书面授权，就只在自己的靶场和公开练习平台里动手。
                </p>
              </div>
              <p className="letter-note">
                以下是学习摘要，不构成法律意见；请以
                <a href="https://flk.npc.gov.cn/" target="_blank" rel="noreferrer">国家法律法规数据库</a>
                的现行正式文本为准。开始任何测试前，先读一遍授权书模板与相关条款。
              </p>
            </section>

            <section id="what">
              <h2>三、砺锋是什么，不是什么</h2>
              <p>
                砺锋是一个可以合法动手的训练场：系统课程、仿真靶场、代码审计、主题题库、综合演练与岗位实战。
                所有域名、账号、订单与数据都是虚构的（统一使用 <code>.test</code> 域名），
                所有「攻击」都发生在浏览器里的沙箱中，不会碰到任何真实系统。
              </p>
              <div className="letter-quote">
                <ShieldCheck size={16} />
                <p>
                  它<strong>不是</strong>真实目标清单，不提供批量扫描、凭证窃取、武器化利用或任何未授权测试方法；
                  它<strong>是</strong>一个让你把「看懂」变成「做出来」，并且留下可复盘记录的地方。
                </p>
              </div>
              <p>
                目前平台有 4 门系统课（22 节）、4 个靶场、6 个代码审计挑战、55 道主题题、
                1 个六阶段综合演练和 3 个岗位实战案例。题量不算多，这是实话。
                所以我把「继续练」的入口也一起放在这里。
              </p>
            </section>

            <section id="practice">
              <h2>四、题目不够，去哪里练</h2>
              <p>
                下面这些是我自己会推荐给同学的公开练习站点。它们大多免费或有免费额度，
                覆盖 Web、CTF、密码学、蓝队与完整靶机。具体规则与收费以各站最新说明为准。
              </p>
              <div className="letter-sites">
                {SITES.map((site) => (
                  <a className="letter-site" key={site.name} href={site.url} target="_blank" rel="noreferrer">
                    <span className="letter-site-head">
                      <strong>{site.name}</strong>
                      <ExternalLink size={12} />
                    </span>
                    <span className="letter-site-what">{site.what}</span>
                    <span className="letter-site-meta mono">
                      <span>{site.fit}</span>
                      <span>{site.lang}</span>
                      <span>{site.price}</span>
                    </span>
                  </a>
                ))}
              </div>
              <p className="letter-note">
                提醒：免费与公益状态可能变化；注册、实名或付费要求请以站点为准。
                无论在哪练习，都只使用平台提供的目标，不要扫描或测试平台之外的任何系统。
              </p>
            </section>

            <section id="ctfhub">
              <h2>五、砺锋 CTF Hub：专门用来巩固的题库</h2>
              <p>
                平台内的题目以「讲清楚原理」为主，数量有限。为了给想反复练手的同学一个更纯粹的刷题区，
                我另外做了一个独立的「砺锋 CTF Hub」：按 Web、密码学、日志分析、杂项分类的挑战题库，
                输入 flag 即时判定，进度保存在你自己的浏览器里，不需要登录。
              </p>
              <p>
                它和主站同名、同风格，但是两个独立项目。在线练手：
                <a href="https://kabaker915.github.io/lifeng-ctfhub/" target="_blank" rel="noreferrer">
                  kabaker915.github.io/lifeng-ctfhub
                </a>
                ；源码在
                <a href="https://github.com/kabaker915/lifeng-ctfhub" target="_blank" rel="noreferrer">
                  github.com/kabaker915/lifeng-ctfhub
                </a>
                。如果打不开，也可以从主站的「题库」页面进入更多练习。
              </p>
            </section>

            <section id="rules">
              <h2>六、三条底线</h2>
              <ol>
                <li>
                  <strong>只测授权资产。</strong> 没有书面授权，不扫描、不探测、不利用。
                  授权要写清范围、时间窗与禁止动作，越界立即停止并报告。
                </li>
                <li>
                  <strong>数据最小化。</strong> 证明漏洞只需要最小样本；看到个人信息不导出、不传播、不保存。
                </li>
                <li>
                  <strong>发现漏洞先报告。</strong> 走平台或厂商的披露渠道，给修复留时间；
                  公开披露前确认对方已知情。了解并遵守你所在地区的法律法规。
                </li>
              </ol>
              <p>
                技术能力决定你能走多快，边界意识决定你能走多远。前者可以练，后者只能自己守。
              </p>
            </section>

            <section id="license">
              <h2>七、关于使用与许可</h2>
              <p>
                砺锋主站与 CTF Hub 的代码以 <strong>PolyForm Noncommercial 1.0.0</strong> 授权，
                课程、题目与文档内容以 <strong>CC BY-NC-SA 4.0</strong> 授权：
                欢迎个人学习、课堂教学与非商业性的 fork 与改进，但<strong>禁止任何形式的商业使用</strong>；
                转载或改编请保留署名，并以相同方式共享。
              </p>
              <p>
                仓库地址：
                <a href="https://github.com/kabaker915/lifeng-platform" target="_blank" rel="noreferrer">
                  github.com/kabaker915/lifeng-platform
                </a>
                。发现问题或有更好的题目想法，欢迎提 issue 或 pull request。
              </p>
            </section>

            <section id="closing">
              <h2>八、写给你</h2>
              <p>
                如果你现在还在打基础，别急。把 HTTP、Linux、一门脚本语言和授权边界学扎实，
                比背一百个 payload 更有用。如果你已经能独立完成一次验证，试着把过程写成别人能复现的报告，
                那才是岗位真正需要的能力。
              </p>
              <p>
                记录比炫技重要，复现比截图重要，长期主义比三分钟热度重要。
                愿你在合法、克制、持续的训练里，慢慢长成自己想成为的那种安全工程师。
              </p>
              <p className="letter-sign">
                砺锋维护者 · <span className="mono">kabaker915</span>
                <br />
                2026 年 11 月 29 日
              </p>
            </section>
          </div>
        </article>

        <aside className="note-side letter-side">
          <div className="side-card">
            <span className="mono-label">本信目录</span>
            <a href="#law" className="side-link">第一步：网络安全法规 <ArrowRight size={13} /></a>
            <a href="#why" className="side-link">为什么要做砺锋 <ArrowRight size={13} /></a>
            <a href="#what" className="side-link">它是什么，不是什么 <ArrowRight size={13} /></a>
            <a href="#practice" className="side-link">题目不够去哪里练 <ArrowRight size={13} /></a>
            <a href="#ctfhub" className="side-link">砺锋 CTF Hub <ArrowRight size={13} /></a>
            <a href="#rules" className="side-link">三条底线 <ArrowRight size={13} /></a>
            <a href="#license" className="side-link">使用与许可 <ArrowRight size={13} /></a>
          </div>

          <div className="side-card">
            <span className="mono-label">法规原文</span>
            <p className="course-desc">在国家法律法规数据库中检索《网络安全法》《数据安全法》《个人信息保护法》与《刑法》的现行文本。</p>
            <a href="https://flk.npc.gov.cn/" target="_blank" rel="noreferrer" className="side-link">
              国家法律法规数据库
              <ArrowRight size={13} />
            </a>
          </div>

          <div className="side-card">
            <span className="mono-label">从这里开始</span>
            <Link to="/courses" className="side-link">系统课程 <ArrowRight size={13} /></Link>
            <Link to="/labs" className="side-link">仿真靶场 <ArrowRight size={13} /></Link>
            <Link to="/bank" className="side-link">主题题库 <ArrowRight size={13} /></Link>
            <Link to="/mission" className="side-link">综合演练 <ArrowRight size={13} /></Link>
          </div>

          <div className="side-card side-tip">
            <span className="mono-label">许可摘要</span>
            <p>代码 PolyForm Noncommercial 1.0.0；内容 CC BY-NC-SA 4.0。允许非商业学习与教学，禁止商用，保留署名。</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
