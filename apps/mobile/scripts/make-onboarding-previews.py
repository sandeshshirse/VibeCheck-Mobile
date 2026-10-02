from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import math
root=Path(__file__).resolve().parents[1]
qa=root/'qa'
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
parts=[('VibeCheck_Onboarding_Previews.png','VIBECHECK / FIRST CHAPTER','Splash, introduction, sign-in and college verification',[
('splash-30','Animated splash'),('welcome','Founder welcome'),('intro','Connection intro'),('icebreakers','Creator icebreakers'),('role','Choose your role'),('signin','Google / email / phone'),('email-signin','Email alternative'),('phone-signin','Phone alternative'),('college-email','College email'),('otp','Verification code'),('colleges','College discovery'),('missing-college','Missing college recovery'),('group','College group details'),('id','ID photo preview'),('confirm','ID details & consent'),('pending','Waiting for review')]),
('VibeCheck_Profile_Vibe_Admin_Previews.png','VIBECHECK / FIND YOUR VIBE','Approval, public profile, six questions and group-creator tools',[
('approved','Approval success'),('rejected','Rejected / resubmit'),('hype','You’re in!'),('profile','Create public profile'),('avatar','Nine avatar choices'),('profile-preview','Public profile preview'),('created','Profile created'),('vibe-intro','Vibe test introduction'),('q1','Mood / question 1'),('q2','Interests / question 2'),('q3','Hangout / question 3'),('q4','Friendship / question 4'),('q5','Teamwork / question 5'),('q6','Values / question 6'),('result','Your six-choice summary'),('home','College home / connected'),('create-group','Create a college group'),('admin','Creator’s admin overview'),('admin-review','Review sample request'),('admin-settings','College group settings'),('help','Verification help'),('privacy','Privacy explanation')])]
for filename,title,subtitle,pages in parts:
 cols=4;w=390;h=1000;gap=24;cellh=1060;top=150
 canvas=Image.new('RGB',(cols*w+(cols+1)*gap,top+math.ceil(len(pages)/cols)*cellh+30),'#FFF9EB');d=ImageDraw.Draw(canvas)
 d.text((gap,30),title,font=ImageFont.truetype(bold,37),fill='#25231F');d.text((gap,88),subtitle,font=ImageFont.truetype(font,22),fill='#625C52')
 for i,(name,label) in enumerate(pages):
  x=gap+(i%cols)*(w+gap);y=top+(i//cols)*cellh
  im=Image.open(qa/('entry-'+name+'.png')).convert('RGB').resize((w,h))
  canvas.paste(im,(x,y));d.rectangle((x,y,x+w,y+h),outline='#25231F',width=2)
  d.text((x+4,y+h+15),f'{i+1:02}  {label}',font=ImageFont.truetype(bold,18),fill='#25231F')
 canvas.save(qa/filename,optimize=True)
 print(filename,canvas.size)
