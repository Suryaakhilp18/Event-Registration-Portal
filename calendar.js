const calendar=[
 [101,'2026-12-11','Asteroid 2036: Planetary Defense Mission','Planetary Defense & Space Simulation','Simulation','Simulation-based event.','Asteroid 2036','Planetary Defense'],
 [102,'2026-12-21','Operation Mars: Interplanetary Mission','Space Conservation','Presentation','Paper presentation on space conservation.','Operation Mars','Space Conservation'],
 [103,'2027-02-10','Women in Science and Space','Hidden Personalities to Leading Personalities','Lecture','Guest lecture by women scientists or faculty, followed by a poster presentation.','Women in','Science & Space'],
 [104,'2027-02-19','Cosmo Hack: 2027','Space Tech','Hackathon','Round 1: Explore the supplied problem statement and pitch a solution. Round 2: Develop a prototype.','Cosmo Hack','2027'],
 [105,'2027-03-20','March Equinox','Balance of Light','Challenge','Three-minute AI space film challenge on the equinox or a 3D visualisation of the equinox.','March','Equinox'],
 [106,'2027-04-12','International Day of Human Space Flight','Human Beyond Earth','Workshop','Model rocketry workshop.','Human Space','Flight']
]
module.exports=calendar.map(([id,iso,title,theme,type,desc,headline,subtitle],index)=>{
 const hack=id===104
 const start=iso+(hack?'T10:00':'T14:00')+':00+05:30'
 const end=iso+(hack?'T15:30':'T16:00')+':00+05:30'
 const format=options=>new Date(start).toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',...options})
 return {id,index,iso,title,theme,type,desc,headline,subtitle,start,end,
  date:format({day:'numeric',month:'long',year:'numeric'}),month:format({month:'long',year:'numeric'}),
  venue:'Venue to be announced',time:hack?'10:00 AM - 3:30 PM IST':'2:00 PM - 4:00 PM IST'}
})
