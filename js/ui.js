/* =====================================================================
   UI interactions: lightbox, menu, legend collapse, search, info panel.
   ===================================================================== */

function showBox(which){
  if($('#info').is(':visible')){
    collapse('info','info-parent .collapse',true);
  }
  $("#lightBox").empty();
  if(which == 'video'){
    $('<iframe width="100%" height="315" src="https://www.youtube.com/embed/GW4s58u8PZo?autoplay=1" frameborder="0" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>').appendTo('#lightBox');
  }else if(which != undefined){
    $("#lightBox")[0].innerHTML = $("#"+which)[0].innerHTML;
  }
  if($('#lightBox').is(':visible') == false){
    $("#info-parent .collapse").click();
    $("#lightBox").fadeIn('slow');
    lightBoxOn = true;
  }
}

function toggleMenu(){
  if($('#menu').is(':visible')){
    $('#hamburger').css('transform', "rotate(0)");
  }else{
    $('#hamburger').css('transform', "rotate(90deg)");
  }
  $('#menu').toggle();
}

function collapse(col, self, top){
  if($('#'+col).is(':visible')){
    if(top){
      $('#'+col).slideUp();
    }else{
      $('#'+col).slideDown();
    }
    $('#'+self).css('transform', "rotate(180deg)");
  }else{
    if(top){
      $('#'+col).slideDown();
    }else{
      $('#'+col).slideUp();
    }
    $('#'+self).css('transform', "rotate(0)");
  }
}

// ---- search papers by title ----
function search(string){
  var found = false;
  string = string.toLowerCase();
  if($('#info').is(':visible') == false){
    $('#info').show();
  }
  $('#info').empty();
  var list = "<ul>";
  var resultCount = 0;
  for(n in nodes){
    if(nodes[n].title.toLowerCase().includes(string)){
      resultCount++;
      var c = new THREE.Color(groups[nodes[n].type]);
      c = c.getHexString();
      list+="<li><a href=\"javascript:zoomTo('"+n.toString()+"')\" ><img class='icon-small' src='textures/zoom.svg'/ alt='view result'></a><a href=\"javascript:updateInfo('"+n+"','"+c+"')\" ><img class='icon-small' src='textures/paper.svg' alt='expand result'/></a><a href=\"javascript:zoomTo('"+n.toString()+"')\" ><p>"+nodes[n].title+"</p></a></li>";
      found = true;
    }
  }
  if(found){
    $('#info').prepend("<p>"+resultCount+" results found</p>");
    list+="</ul>";
    $('#info').append(list);
  }
  else{
    list+="<p>No results found</p>";
    $('#info').append(list);
  }
}

// ---- cycle through featured "diamond" papers ----
function nextDiamond(){
  var node = nodes[tabs[tabCounter]];
  var c = new THREE.Color(groups[node.type]);
  updateInfo(tabs[tabCounter],c, node);
  zoomTo(tabs[tabCounter]);
  if(tabCounter < tabs.length-1){
    tabCounter++;
  }else{
    tabCounter = 0;
  }
}

// ---- populate the info panel for a clicked/selected paper ----
function updateInfo(index, color, node){
  if(node == undefined){
    node = nodes[index.trim()];
  }
  $('#info').empty();
  if(editSelect[index]!=undefined){
    if(editSelect[index].rt!=undefined){
      var rt = editSelect[index].rt;
      $('#info').append("<a href='https://www.nature.com/articles/"+index+"' target='_blank' class='rt'><img src='textures/eye.svg' alt='visualize icon' class='icon' style='position: relative; top: 8px;'/><p>Visualize featured paper</p></a>");
    }
  }
  $('#info').append("<h1>"+node.title+"</h1><h2><span style='color:#"+color+"'>"+node.type+"</span> "+node.year+"</h2><a href='https://www.nature.com/articles/"+index+"' target='_blank'><img src='textures/new-tab.svg' alt='open paper' class='icon'/></a>").fadeIn('slow');

  var edges = edgelist.filter(obj => {
    return obj.source === index || obj.target === index;
  });
  if(edges.length > 0){
    var list = "<p>Cocited with </p><ul>";
    for(l=0;l<edges.length;l++){
      var ttl;
      var zid;
      if(edges[l].source == index){
        ttl = nodes[edges[l].target].title;
        zid = edges[l].target;
      }else{
        ttl = nodes[edges[l].source].title;
        zid = edges[l].source;
      }
      list+="<li><a href=\"javascript:zoomTo('"+zid.toString()+"')\" ><img class='icon-small' src='textures/zoom.svg'/ alt='view result'></a><a href=\"javascript:updateInfo('"+zid+"','"+color+"')\" ><img class='icon-small' src='textures/paper.svg' alt='expand result'/></a><a href=\"javascript:zoomTo('"+zid+"')\" ><p>"+ttl+"</p></a></li>";
    }
    list+="</ul>";
    $('#info').append(list);
    if(editSelect[index]!= undefined || poi[index]!=undefined){
      $('#info').append('<p class="nextDiamond" onclick="nextDiamond()" tabindex="0">Next Diamond</p>');
    }
  }
}

document.getElementById('search').addEventListener("focus", function(event){
  $('#search').val('');
});

// ---- keyboard handling ----
window.addEventListener("keyup", function(event) {
  var elementId = (event.target || event.srcElement).id;
  if(lightBoxOn && elementId!="ui" && elementId!="lightBox"){
    lightBoxOn = false;
    $('#lightBox').fadeOut();
  }
  // escape closes lightbox
  if (event.keyCode === 27) {
    onMouseDown({target:{id:'close'}});
  }
});
