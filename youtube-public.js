'use strict';
// Optional public browser API key, restricted by the project owner to the production
// site's HTTPS referrer and the YouTube Data API v3. Never use a private server key.
window.GEMY_YOUTUBE_BROWSER_KEY='AIzaSyBgNnAf7_jWEm5V49Ww_A2bMeIH8f8qI3s';
window.GemyPublicYouTube=(()=>{
 const API='https://www.googleapis.com/youtube/v3/';
 const ID=/^[A-Za-z0-9_-]{11}$/;
 async function get(route,params,key,signal){
  const u=new URL(route,API);u.search=new URLSearchParams({...params,key});
  const res=await fetch(u,{signal,credentials:'omit',cache:'no-store',referrerPolicy:'strict-origin-when-cross-origin'});
  if(!res.ok)throw Error('Public YouTube API returned '+res.status);
  return res.json();
 }
 const value=(x)=>typeof x==='string'&&/^\d+$/.test(x)&&Number.isSafeInteger(Number(x))?Number(x):null;
 async function load(previous,signal){
  const key=window.GEMY_YOUTUBE_BROWSER_KEY;if(!key)throw Error('Not configured');
  const ids=previous.channels.map(c=>c.id);
  const result=await get('channels',{part:'contentDetails',id:ids.join(','),fields:'items(id,contentDetails/relatedPlaylists/uploads)'},key,signal);
  const playlists=new Map(result.items?.map(x=>[x.id,x.contentDetails?.relatedPlaylists?.uploads]));
  const listings=await Promise.all(ids.map(id=>{
   const playlistId=playlists.get(id);if(!playlistId)throw Error('Missing upload playlist');
   return get('playlistItems',{part:'contentDetails',playlistId,maxResults:'25',fields:'items(contentDetails/videoId)'},key,signal);
  }));
  const byChannel=listings.map(list=>list.items?.map(x=>x.contentDetails?.videoId).filter(x=>ID.test(x||''))||[]);
  const videos=[...new Set(byChannel.flat())];if(!videos.length)throw Error('No public videos');
  const response=await get('videos',{part:'snippet,statistics,status',id:videos.join(','),fields:'items(id,status/privacyStatus,snippet(channelId,title,publishedAt,liveBroadcastContent),statistics(viewCount,likeCount,commentCount))'},key,signal);
  const map=new Map(response.items?.map(v=>[v.id,v]));
  const channels=previous.channels.map((c,i)=>{
   const previousKind=new Map(c.published.map(v=>[v.id,v.type]));
   const published=byChannel[i].map(x=>map.get(x)).filter(v=>v?.status?.privacyStatus==='public'&&v.snippet?.channelId===c.id&&v.snippet?.liveBroadcastContent!=='upcoming'&&v.snippet?.title&&Number.isFinite(Date.parse(v.snippet.publishedAt))).map(v=>({id:v.id,title:v.snippet.title,type:previousKind.get(v.id)||null,url:'https://www.youtube.com/watch?v='+v.id,date:v.snippet.publishedAt,views:value(v.statistics?.viewCount),likes:value(v.statistics?.likeCount),comments:value(v.statistics?.commentCount)})).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,15);
   if(!published.length)throw Error('No public videos for a channel');
   return {id:c.id,handle:c.handle,name:c.name,published};
  });
  return {channels,asOf:new Date().toISOString()};
 }
 return {load};
})();
