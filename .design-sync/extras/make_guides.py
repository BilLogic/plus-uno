# Builds the guidance sections for the Claude design system from plus-uno's generated agent docs.
# Usage: python3 -I make_guides.py <path to plus-uno> <output dir>
import os,re,sys
src=os.path.join(sys.argv[1],'design-system/agent-views'); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
F=lambda *n:['foundations/%s.md'%x for x in n]; P=lambda *n:['patterns/%s.md'%x for x in n]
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
    parts=['# '+title]
    for f in files:
        t=open(os.path.join(src,f)).read()
        t=re.sub(r'<!--.*?-->\n?','',t,flags=re.S)
        t=re.sub(r'^\*\*(Kind|Storybook page):\*\*.*\n','',t,flags=re.M)
        t=re.sub(r'\[([^\]]+)\]\((?!https?:)[^)]*\)',r'\1',t)   # repo-relative links would break
        t=re.sub(r'^(#{1,5}) ',r'#\1 ',t,flags=re.M)
        parts.append(t.strip())
    open(os.path.join(out,slug+'.md'),'w').write('\n\n'.join(parts)+'\n')
used={f for _,_,fs in sections for f in fs}
all_={os.path.relpath(os.path.join(d,n),src) for d,_,ns in os.walk(src) for n in ns if n.endswith('.md') and d.split('/')[-1] in ('foundations','patterns','ai','motion','containers')}
print('left out:',sorted(all_-used))
