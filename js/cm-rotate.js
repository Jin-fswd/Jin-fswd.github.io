/*!
 * cm-rotate.js
 * Copyright (c) 2013 Jongmin Kim (http://cmiscm.com)
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 *
 * Refactored for this portfolio from Hyung jin (Jin) Ahn's modified copy.
 */
(function (window) {
  "use strict";

  var PI = Math.PI / 180;

  function wrapIndex(index, total) {
    if (!total) return 0;
    return ((index % total) + total) % total;
  }

  function wrapAngle(angle) {
    return ((angle % 360) + 360) % 360;
  }

  function CardWheel(options) {
    this.container = options.container;
    this.cards = options.cards || [];
    this.cardWidth = options.cardWidth || 200;
    this.cardHeight = options.cardHeight || 300;
    this.yOffset = options.yOffset == null ? 100 : options.yOffset;
    this.gap = options.gap || 12;
    this.radius = options.radius || 400;
    this.stretch = options.stretch == null ? 2 : options.stretch;
    this.maxScale = options.maxScale == null ? 1.7 : options.maxScale;
    this.minScale = options.minScale == null ? 0.6 : options.minScale;
    this.reducedMotion = !!options.reducedMotion;
    this.onOpen = options.onOpen || function () {};
    this.onSettle = options.onSettle || function () {};
    this.rotation = options.rotation || 0;
    this.velocity = 0;
    this.dragging = false;
    this.dragMoved = false;
    this.pointerId = null;
    this.startX = 0;
    this.startY = 0;
    this.lastX = 0;
    this.lastTime = 0;
    this.raf = 0;
    this.paused = false;
    this.heldCard = null;
    this.snapping = false;
    this.snapTarget = null;
    this.awaitingSettle = false;
    this.bound = {};
    this.slotCount = this.cards.length;
    if (!options.gap && this.slotCount) {
      this.gap = 360 / this.slotCount;
    }
    this.measure();
    this.bind();
    this.loop = this.loop.bind(this);
    this.raf = window.requestAnimationFrame(this.loop);
  }

  CardWheel.prototype.measure = function () {
    var rect = this.container.getBoundingClientRect();
    this.centerX = rect.width / 2;
    this.centerY = rect.height + this.yOffset;
  };

  CardWheel.prototype.bind = function () {
    var self = this;
    this.bound.down = function (event) {
      self.onPointerDown(event);
    };
    this.bound.move = function (event) {
      self.onPointerMove(event);
    };
    this.bound.up = function (event) {
      self.onPointerUp(event);
    };
    this.bound.wheel = function (event) {
      self.onWheel(event);
    };
    this.bound.resize = function () {
      self.measure();
      self.render();
    };
    this.bound.key = function (event) {
      self.onKey(event);
    };
    this.bound.drag = function (event) {
      event.preventDefault();
    };

    this.container.addEventListener("pointerdown", this.bound.down);
    window.addEventListener("pointermove", this.bound.move);
    window.addEventListener("pointerup", this.bound.up);
    window.addEventListener("pointercancel", this.bound.up);
    this.container.addEventListener("wheel", this.bound.wheel, { passive: false });
    window.addEventListener("resize", this.bound.resize);
    this.container.addEventListener("keydown", this.bound.key);
    this.container.addEventListener("dragstart", this.bound.drag);
  };

  CardWheel.prototype.destroy = function () {
    window.cancelAnimationFrame(this.raf);
    this.container.removeEventListener("pointerdown", this.bound.down);
    window.removeEventListener("pointermove", this.bound.move);
    window.removeEventListener("pointerup", this.bound.up);
    window.removeEventListener("pointercancel", this.bound.up);
    this.container.removeEventListener("wheel", this.bound.wheel);
    window.removeEventListener("resize", this.bound.resize);
    this.container.removeEventListener("keydown", this.bound.key);
    this.container.removeEventListener("dragstart", this.bound.drag);
  };

  CardWheel.prototype.setPaused = function (paused) {
    this.paused = paused;
    if (paused) {
      this.velocity = 0;
      this.snapping = false;
      this.snapTarget = null;
      this.awaitingSettle = false;
    }
  };

  CardWheel.prototype.holdCard = function (card) {
    this.heldCard = card || null;
  };

  CardWheel.prototype.markUserSpin = function () {
    this.awaitingSettle = true;
  };

  CardWheel.prototype.maybeSettle = function () {
    if (!this.awaitingSettle) return;
    if (this.paused || this.dragging) return;
    if (Math.abs(this.velocity) > 0.02) return;
    if (this.snapping) return;
    if (Math.abs(this.nearestTurn()) > 0.4) return;
    this.awaitingSettle = false;
    this.onSettle();
  };

  CardWheel.prototype.setReducedMotion = function (value) {
    this.reducedMotion = !!value;
    if (this.reducedMotion) this.velocity = 0;
  };

  CardWheel.prototype.nearestTurn = function () {
    var slot = this.frontCardIndex();
    var current = wrapAngle(270 + this.rotation + slot * this.gap);
    var turn = 270 - current;
    if (turn > 180) turn -= 360;
    if (turn < -180) turn += 360;
    return turn;
  };

  CardWheel.prototype.snapToNearest = function (animate) {
    var turn = this.nearestTurn();
    if (Math.abs(turn) < 0.05) {
      this.snapping = false;
      this.snapTarget = null;
      return;
    }
    if (!animate || this.reducedMotion) {
      this.rotation = wrapAngle(this.rotation + turn);
      this.velocity = 0;
      this.snapping = false;
      this.snapTarget = null;
      this.render();
      return;
    }
    this.snapping = true;
    this.snapTarget = wrapAngle(this.rotation + turn);
  };

  CardWheel.prototype.spinBy = function (degrees) {
    this.rotation = wrapAngle(this.rotation + degrees);
    this.velocity = 0;
    this.snapping = false;
    this.snapTarget = null;
    this.render();
  };

  CardWheel.prototype.bringToFront = function (projectId) {
    if (!this.cards.length) return;
    var bestSlot = 0;
    var bestDelta = 999;
    for (var slot = 0; slot < this.slotCount; slot++) {
      if (this.cards[slot].getAttribute("data-project") !== projectId) continue;
      var angle = wrapAngle(270 + this.rotation + slot * this.gap);
      var delta = Math.abs(angle - 270);
      if (delta > 180) delta = 360 - delta;
      if (delta < bestDelta) {
        bestDelta = delta;
        bestSlot = slot;
      }
    }
    var current = wrapAngle(270 + this.rotation + bestSlot * this.gap);
    var turn = 270 - current;
    if (turn > 180) turn -= 360;
    if (turn < -180) turn += 360;
    this.rotation = wrapAngle(this.rotation + turn);
    this.velocity = 0;
    this.render();
  };

  CardWheel.prototype.edgeProjectId = function (last) {
    var ids = [];
    for (var i = 0; i < this.cards.length; i++) {
      var id = this.projectId(i);
      if (id && ids.indexOf(id) === -1) ids.push(id);
    }
    if (!ids.length) return "";
    return last ? ids[ids.length - 1] : ids[0];
  };

  CardWheel.prototype.jumpToProject = function (projectId) {
    if (!projectId) return;
    this.velocity = 0;
    this.snapping = false;
    this.snapTarget = null;
    this.bringToFront(projectId);
  };

  CardWheel.prototype.projectId = function (cardIndex) {
    var card = this.cards[cardIndex];
    return card ? card.getAttribute("data-project") : "";
  };

  CardWheel.prototype.frontCardIndex = function () {
    var best = 0;
    var bestDelta = 999;
    for (var i = 0; i < this.cards.length; i++) {
      var angle = wrapAngle(270 + this.rotation + i * this.gap);
      var delta = Math.abs(angle - 270);
      if (delta > 180) delta = 360 - delta;
      if (delta < bestDelta) {
        bestDelta = delta;
        best = i;
      }
    }
    return best;
  };

  CardWheel.prototype.onPointerDown = function (event) {
    if (this.paused) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    this.dragging = true;
    this.snapping = false;
    this.snapTarget = null;
    this.dragMoved = false;
    this.pointerId = event.pointerId;
    this.startX = this.lastX = event.clientX;
    this.startY = event.clientY;
    this.lastTime = performance.now();
    this.velocity = 0;
    this.axis = null;
  };

  CardWheel.prototype.onPointerMove = function (event) {
    if (!this.dragging || event.pointerId !== this.pointerId) return;
    var dx = event.clientX - this.startX;
    var dy = event.clientY - this.startY;

    if (!this.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      this.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (this.axis === "y") {
        this.dragging = false;
        return;
      }
    }

    if (this.axis !== "x") return;
    event.preventDefault();
    this.dragMoved = true;
    var now = performance.now();
    var step = event.clientX - this.lastX;
    var dt = Math.max(16, now - this.lastTime);
    this.rotation = wrapAngle(this.rotation + step * 0.18);
    this.velocity = this.reducedMotion ? 0 : (step * 0.18 * 16) / dt;
    this.lastX = event.clientX;
    this.lastTime = now;
    this.markUserSpin();
    this.render();
  };

  CardWheel.prototype.onPointerUp = function (event) {
    if (event.pointerId !== this.pointerId) return;
    var wasDrag = this.dragMoved;
    this.dragging = false;
    this.pointerId = null;
    this.axis = null;
    if (wasDrag) {
      this.suppressClick = true;
      var self = this;
      window.setTimeout(function () {
        self.suppressClick = false;
      }, 0);
    }
  };

  CardWheel.prototype.onWheel = function (event) {
    if (this.paused) return;
    var delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!delta) return;
    event.preventDefault();
    this.snapping = false;
    this.snapTarget = null;
    this.rotation = wrapAngle(this.rotation + delta * 0.08);
    this.velocity = this.reducedMotion ? 0 : delta * 0.02;
    this.markUserSpin();
    this.render();
    if (this.reducedMotion) this.snapToNearest(false);
    this.maybeSettle();
  };

  CardWheel.prototype.onKey = function (event) {
    if (this.paused) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      this.spinBy(this.gap);
      this.markUserSpin();
      this.maybeSettle();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.spinBy(-this.gap);
      this.markUserSpin();
      this.maybeSettle();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      var edgeId = this.edgeProjectId(event.key === "End");
      if (!edgeId) return;
      this.jumpToProject(edgeId);
      this.markUserSpin();
      var exposed = this.exposedCard(edgeId);
      if (exposed) exposed.focus();
      this.maybeSettle();
    } else if (event.key === "Enter" || event.key === " ") {
      var target = event.target.closest("[data-project]");
      if (!target && event.target === this.container) {
        var slot = this.frontCardIndex();
        target = this.cards[slot];
      }
      if (!target) return;
      event.preventDefault();
      this.onOpen(target.getAttribute("data-project"), target);
    }
  };

  CardWheel.prototype.loop = function () {
    if (!this.paused && !this.dragging && Math.abs(this.velocity) > 0.02) {
      this.rotation = wrapAngle(this.rotation + this.velocity);
      this.velocity *= this.reducedMotion ? 0 : 0.95;
      this.render();
    } else if (!this.dragging && !this.paused) {
      this.velocity = 0;
      if (this.snapping && this.snapTarget != null) {
        var current = this.rotation;
        var delta = this.snapTarget - current;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        if (Math.abs(delta) < 0.2) {
          this.rotation = this.snapTarget;
          this.snapping = false;
          this.snapTarget = null;
        } else {
          this.rotation = wrapAngle(this.rotation + delta * 0.22);
        }
        this.render();
      } else if (!this.snapping) {
        var turn = this.nearestTurn();
        if (Math.abs(turn) > 0.4) this.snapToNearest(!this.reducedMotion);
      }
    } else if (!this.dragging) {
      this.velocity = 0;
    }
    this.maybeSettle();
    this.raf = window.requestAnimationFrame(this.loop);
  };

  CardWheel.prototype.scaleFor = function (angle) {
    var delta = Math.abs(angle - 270);
    if (delta > 180) delta = 360 - delta;
    var t = Math.min(1, delta / 90);
    return this.maxScale + (this.minScale - this.maxScale) * t;
  };

  CardWheel.prototype.render = function () {
    if (!this.cards.length) return;
    for (var slot = 0; slot < this.slotCount; slot++) {
      var angle = wrapAngle(270 + this.rotation + slot * this.gap);
      var card = this.cards[slot];
      if (card === this.heldCard) continue;
      if (angle > 18 && angle < 162) {
        card.style.visibility = "hidden";
        card.style.pointerEvents = "none";
        continue;
      }
      this.place(card, angle);
    }
    this.syncExposedCards();
  };

  CardWheel.prototype.frontDelta = function (card) {
    var angle = Number(card.dataset.angle || 270);
    var delta = Math.abs(angle - 270);
    if (delta > 180) delta = 360 - delta;
    return delta;
  };

  CardWheel.prototype.syncExposedCards = function () {
    var chosen = {};
    var i;
    var card;
    var id;
    var delta;
    var copy;
    var current;

    for (i = 0; i < this.cards.length; i++) {
      card = this.cards[i];
      if (card === this.heldCard) continue;
      if (card.style.visibility === "hidden") continue;
      id = card.getAttribute("data-project");
      delta = this.frontDelta(card);
      copy = card.getAttribute("data-copy");
      current = chosen[id];
      if (!current || delta < current.delta - 0.5 || (Math.abs(delta - current.delta) <= 0.5 && copy === "0")) {
        chosen[id] = { card: card, delta: delta, copy: copy };
      }
    }

    for (i = 0; i < this.cards.length; i++) {
      card = this.cards[i];
      if (card === this.heldCard) continue;
      id = card.getAttribute("data-project");
      if (chosen[id] && chosen[id].card === card) {
        card.removeAttribute("aria-hidden");
        card.tabIndex = 0;
      } else {
        card.setAttribute("aria-hidden", "true");
        card.tabIndex = -1;
      }
    }
  };

  CardWheel.prototype.exposedCard = function (projectId) {
    for (var i = 0; i < this.cards.length; i++) {
      var card = this.cards[i];
      if (card.getAttribute("data-project") !== projectId) continue;
      if (card === this.heldCard) continue;
      if (card.getAttribute("aria-hidden") === "true") continue;
      if (card.style.visibility === "hidden") continue;
      return card;
    }
    return null;
  };

  CardWheel.prototype.place = function (card, angle) {
    var rad = angle * PI;
    var featured = card.getAttribute("data-featured") === "true";
    var scale = this.scaleFor(angle) * (featured ? 1.08 : 1);
    var width = card.offsetWidth || this.cardWidth;
    var height = card.offsetHeight || this.cardHeight;
    var x = Math.cos(rad) * this.radius * this.stretch + this.centerX - width / 2;
    var y = Math.sin(rad) * this.radius + this.centerY - height / 2;
    var tilt = angle + 90;
    var delta = Math.abs(angle - 270);
    if (delta > 180) delta = 360 - delta;
    card.style.visibility = "visible";
    card.style.pointerEvents = "auto";
    card.style.zIndex = String(Math.round(200 - delta));
    card.style.transform =
      "translate(" + x + "px, " + y + "px) rotate(" + tilt + "deg) scale(" + scale + ")";
    card.dataset.angle = String(Math.round(angle));
    card.dataset.tx = String(x);
    card.dataset.ty = String(y);
    card.dataset.rot = String(tilt);
    card.dataset.scale = String(scale);
  };

  CardWheel.prototype.cardBox = function (card) {
    return card.getBoundingClientRect();
  };

  window.CardWheel = CardWheel;
})(window);
