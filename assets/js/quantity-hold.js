(function(){
    'use strict';

    var HOLD_DELAY=400;
    var INITIAL_REPEAT_DELAY=280;
    var MIN_REPEAT_DELAY=55;
    var ACCELERATION=0.82;
    var active=null;
    var holdTimer=0;
    var repeatTimer=0;
    var suppressButton=null;
    var suppressTimer=0;

    function quantityButton(target){
        if(!target||!target.closest)return null;
        return target.closest('.qty-control > .qty-btn');
    }

    function stopRepeat(){
        window.clearTimeout(holdTimer);
        window.clearTimeout(repeatTimer);
        holdTimer=0;
        repeatTimer=0;
    }

    function currentButton(){
        if(!active)return null;
        if(active.button.isConnected)return active.button;
        if(active.controlId){
            var control=document.getElementById(active.controlId);
            if(control){
                var controls=Array.prototype.filter.call(control.children,function(child){return child.matches('.qty-btn');});
                if(controls[active.buttonIndex])return controls[active.buttonIndex];
            }
        }
        if(active.detailId!==null){
            var cards=document.querySelectorAll('[data-detail-id]');
            for(var i=0;i<cards.length;i++){
                if(cards[i].dataset.detailId!==active.detailId)continue;
                var buttons=cards[i].querySelectorAll('.qty-control > .qty-btn');
                if(buttons[active.buttonIndex])return buttons[active.buttonIndex];
            }
        }
        return null;
    }

    function repeatStep(){
        var button=currentButton();
        if(!active||!button){
            finishHold();
            return;
        }
        active.button=button;
        button.click();
        active.steps++;
        var delay=Math.max(MIN_REPEAT_DELAY,INITIAL_REPEAT_DELAY*Math.pow(ACCELERATION,active.steps));
        repeatTimer=window.setTimeout(repeatStep,delay);
    }

    function beginRepeat(){
        if(!active||!active.button.isConnected)return;
        active.started=true;
        repeatStep();
    }

    function finishHold(shouldSuppressClick){
        if(!active)return;
        var held=active;
        stopRepeat();
        active=null;
        if(held.started&&shouldSuppressClick){
            suppressButton=held.button;
            window.clearTimeout(suppressTimer);
            suppressTimer=window.setTimeout(function(){suppressButton=null;},500);
        }
    }

    document.addEventListener('pointerdown',function(event){
        if(event.button!==0||!event.isPrimary)return;
        var button=quantityButton(event.target);
        if(!button||button.disabled)return;
        finishHold();
        var control=button.closest('.qty-control');
        var buttons=control?Array.prototype.filter.call(control.children,function(child){return child.matches('.qty-btn');}):[];
        var detail=button.closest('[data-detail-id]');
        active={
            button:button,
            pointerId:event.pointerId,
            started:false,
            steps:0,
            controlId:control&&control.id,
            detailId:detail?detail.dataset.detailId:null,
            buttonIndex:buttons.indexOf(button)
        };
        holdTimer=window.setTimeout(beginRepeat,HOLD_DELAY);
    },true);

    document.addEventListener('pointerup',function(event){
        if(active&&event.pointerId===active.pointerId){
            var releasedButton=quantityButton(event.target);
            finishHold(releasedButton===active.button);
        }
    },true);

    document.addEventListener('pointercancel',function(event){
        if(active&&event.pointerId===active.pointerId)finishHold();
    },true);

    document.addEventListener('click',function(event){
        var button=quantityButton(event.target);
        if(event.isTrusted&&button&&button===suppressButton){
            event.preventDefault();
            event.stopImmediatePropagation();
            suppressButton=null;
            window.clearTimeout(suppressTimer);
        }
    },true);

    document.addEventListener('contextmenu',function(event){
        if(quantityButton(event.target))event.preventDefault();
    });

    document.addEventListener('visibilitychange',function(){
        if(document.hidden)finishHold();
    });
})();
