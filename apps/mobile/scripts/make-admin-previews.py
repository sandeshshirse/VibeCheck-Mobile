from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]
out=root.parent
fontroot=root/'node_modules/@expo-google-fonts'
head=ImageFont.truetype(str(fontroot/'oswald/600SemiBold/Oswald_600SemiBold.ttf'),40)
label=ImageFont.truetype(str(fontroot/'space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf'),18)
small=ImageFont.truetype(str(fontroot/'space-grotesk/400Regular/SpaceGrotesk_400Regular.ttf'),20)
sets=[('VibeCheck_Admin_Onboarding_Previews.png','ADMIN ONBOARDING / YOUR CREATOR CHAPTER',[('welcome','Creator welcome'),('signin','Sign-in options'),('email','College email + OTP'),('identity','Private admin identity'),('capture','ID camera / upload'),('confirm','Confirm ID details'),('group','Create your group'),('branding','Public logo + colors'),('brand-preview','Branding preview'),('access','Delegated access'),('ready','Setup complete'),('dashboard','Admin portal')]),('VibeCheck_Admin_Portal_Previews.png','ADMIN PORTAL / CAMPUS CONTROL',[('requests','ID request queue'),('review','Review a join request'),('members','Manage members'),('compose-announcement','Write an announcement'),('announcements','Community bulletin'),('compose-poll','Create a poll'),('polls','Poll previews'),('groups','Topic group management'),('tags','Custom tag review'),('analytics','Local community insights'),('member-view','Member-facing branding'),('help','Creator guide')])]
for filename,title,items in sets:
 w,h=293,750;gap=28;top=155;footer=65;canvas=Image.new('RGB',(gap+4*(w+gap),top+3*(h+footer+gap)+gap),'#F3EEF8');d=ImageDraw.Draw(canvas)
 d.text((gap,26),'VIBECHECK',font=small,fill='#7152A3');d.text((gap,60),title,font=head,fill='#25231F');d.text((gap,113),'Connected native UI • editable vector doodles • purple + white',font=small,fill='#625C52')
 for index,(key,name) in enumerate(items):
  path=root/'qa'/f'admin-{key}.png'
  if key=='identity' and (root/'qa/admin-frames/0170.png').exists():path=root/'qa/admin-frames/0170.png'
  if key=='review' and (root/'qa/admin-frames/0470.png').exists():path=root/'qa/admin-frames/0470.png'
  pic=Image.open(path).convert('RGB').resize((w,h),Image.Resampling.LANCZOS);x=gap+(index%4)*(w+gap);y=top+(index//4)*(h+footer+gap);canvas.paste(pic,(x,y));d.rectangle((x-1,y-1,x+w,y+h),outline='#D9C9F2',width=2);d.text((x,y+h+14),f'{index+1:02}  {name}',font=label,fill='#25231F')
 canvas.save(out/filename)
 print(out/filename)
