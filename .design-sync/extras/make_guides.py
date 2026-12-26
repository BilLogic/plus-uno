# Builds the guidance sections for the Claude design system from plus-uno's generated agent docs.
# Usage: python3 -I make_guides.py <path to plus-uno> <output dir>
import os,re,sys
src=os.path.join(sys.argv[1],'design-system/agent-views'); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
F=lambda *n:['foundations/%s.md'%x for x in n]; P=lambda *n:['patterns/%s.md'%x for x in n]
def for_design_agent(t):
    """Drops what only works inside the repo: rule anchors, examples that import docs helpers, repo paths, empty Related."""
    t=re.sub(r' \{#[a-z0-9-]+\}$','',t,flags=re.M)
    def example(m):
        code=m.group(1)
        return '' if '@/storybook-docs/' in code or 'STATUSES' in code else '### In code\n\n```jsx\n%s```\n' % code
    t=re.sub(r'^#{2,3} In code\n\nFrom [^\n]*\n\n```jsx\n(.*?)```\n?',example,t,flags=re.M|re.S)
    # Where a generated table comes from is upkeep, not guidance. Any other repo path keeps its sentence, as the file name alone.
    t=re.sub(r'^The (?:token table is generated|sound sheet is read) from .*\n?','',t,flags=re.M)
    t=re.sub(r'`(?:design-system|scripts)/(?:[^`/]*/)*([^`/]+)`',r'`\1`',t)
    t=re.sub(r'^#{3,4} Related\n+(?=#|\Z)','',t,flags=re.M)
    return t

def containers():
    """The overview builds its container list in code, so its agent file has none; take each container's own line."""
    base=os.path.join(sys.argv[1],'design-system/src/components/containers')
    lines=[]
    for name in ('Frame','Page','Section','Card','Modal','Panel','Popup'):
        t=re.sub(r'<!--.*?-->\n?','',open(os.path.join(base,name,'index.md')).read(),flags=re.S)
        paras=[p.strip() for p in t.split('\n\n') if p.strip() and not p.startswith('Import ')]
        end=next(i for i,p in enumerate(paras) if p.startswith(('The examples','Also asked','**Import')))
        lines.append('- **%s.** %s' % (name,paras[end-1]))
    return '## The seven containers, one line each\n\n'+'\n'.join(lines)

# Tables the docs site draws from code never reach the agent files; say so where one is missing.
TOKENS_NOTE='Token tables and swatches from the docs are not in this file: read the values in `tokens.css` and `tokens.json`.'
NOTES={**{slug:TOKENS_NOTE for slug in ('02-color','03-type','04-space','05-elevation')},
 '07-motion':'The spring table (stiffness, ratio, timing) is not in this file: read the `--ds-motion-*` values in `components/bundle.css`.',
 '08-sound':'The sound sheet, level, registry and always-silent tables are not in this file. Ask the design team before adding a sound.'}

sections=[
 ('01-voice','Voice, language and messages',F('ContentVoiceAndTone','ContentLanguage','ContentMessages')),
 ('02-color','Color',F('Colors','TokensColor')),
 ('03-type','Typography',F('Typography','TokensTypography')),
 ('04-space','Spacing, size, grid, border and radius',F('Spacing','Dimensions','Grid','Border','Radius','TokensSpacingAndSize')),
 ('05-elevation','Elevation',F('ElevationOverview','ElevationLayerSystem','ElevationColor','ElevationMaterial','ElevationShadowRamp','ElevationUsage','ElevationAccessibility','TokensElevationAndLayers')),
 ('06-art','Icons, illustrations and logos',F('Icons','Illustrations','Logos')),
 ('07-motion','Motion',F('MotionPrinciples','MotionPhysics','MotionTransitions','MotionChoreography','TokensMotion')+['motion/library.md']),
 ('08-sound','Sound',F('SoundOverview','SoundWhenToPlay','SoundSounds','SoundWithMotion','SoundSettings')),
 ('09-accessibility','Accessibility',F('Accessibility')),
 ('10-actions','Actions and forms',P('CommonActions','Forms')),
 ('11-states','Empty, loading, errors, disabled and read-only',P('Empty','Loading','Errors','Disabled','ReadOnly')),
 ('12-finding','Navigation, search and filtering',P('Navigation','Search','Filtering')),
 ('13-signals','Notifications, indicators and overflow',P('Notifications','Indicators','Overflow')),
 ('14-ai','AI in the page',['ai/AiSuggestions.md']),
 ('15-containers','Screen containers',['containers/ContainersOverview.md']),
]
for slug,title,files in sections:
    parts=['# '+title]+([NOTES[slug]] if slug in NOTES else [])
    for f in files:
        t=open(os.path.join(src,f)).read()
        t=re.sub(r'<!--.*?-->\n?','',t,flags=re.S)
        t=re.sub(r'^\*\*(Kind|Storybook page):\*\*.*\n','',t,flags=re.M)
        t=re.sub(r'\[([^\]]+)\]\((?!https?:)[^)]*\)',r'\1',t)   # repo-relative links would break
        t=re.sub(r'^(#{1,5}) ',r'#\1 ',t,flags=re.M)
        parts.append(for_design_agent(t).strip())
    if slug=='15-containers': parts.append(containers())
    open(os.path.join(out,slug+'.md'),'w').write('\n\n'.join(parts)+'\n')
used={f for _,_,fs in sections for f in fs}
all_={os.path.relpath(os.path.join(d,n),src) for d,_,ns in os.walk(src) for n in ns if n.endswith('.md') and d.split('/')[-1] in ('foundations','patterns','ai','motion','containers')}
print('left out:',sorted(all_-used))
