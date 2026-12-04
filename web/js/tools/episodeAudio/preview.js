(function (Q, $, window, undefined) {

/**
 * Format a duration in seconds as "m:ss" (or "h:mm:ss" past an hour) —
 * copy of Media/episode/preview.js's own private _formatDuration(), kept
 * local rather than shared since that one isn't exported.
 * @method _formatDuration
 * @private
 * @param {Number} seconds
 * @return {String}
 */
function _formatDuration(seconds) {
	seconds = Math.max(0, Math.round(seconds || 0));
	var h = Math.floor(seconds / 3600);
	var m = Math.floor((seconds % 3600) / 60);
	var s = seconds % 60;
	var ss = (s < 10 ? "0" : "") + s;
	if (h > 0) {
		return h + ":" + (m < 10 ? "0" : "") + m + ":" + ss;
	}
	return m + ":" + ss;
}

/**
 * Renders one Media/episodeAudio stream as a simple card -- cover art,
 * title, duration, upload date -- for use inside a Streams/related grid
 * (see Media/channel.js's "audios" tab) or the category-filtered /clips
 * listing. Streams/related resolves this tool automatically by naming
 * convention (streamType + "/preview"), the same way Media/episode/preview
 * is resolved for "Media/episode" streams and Media/gallery/preview for
 * "Media/gallery" streams.
 *
 * Deliberately much simpler than Media/episode/preview.js (same reasoning
 * as Media/gallery/preview.js's own doc comment): that tool supports
 * several layouts because video content wants a views count, author
 * byline, etc. An audio episode card needs just cover + title + duration +
 * date, so this never needs to track future layout changes made there.
 * @class Media episodeAudio preview
 * @constructor
 */
Q.Tool.define("Media/episodeAudio/preview", ["Streams/preview"], function (options, preview) {
	var tool = this;
	tool.preview = preview;
	preview.state.onRefresh.add(tool.refresh.bind(tool), tool);
}, {
	onInvoke: function () {
		// Same Q.Media.loadClip()/Q.invoke() pattern Media/episode/
		// preview.js's own openFullEpisode() uses — an audio episode opens
		// through the exact same Media/clip page a video episode does.
		var tool = this;
		var stream = tool.stream;
		if (!stream) {
			return;
		}
		Q.Media.loadClip(stream.fields.name.split('/').pop(), {
			publisherId: stream.fields.publisherId,
			trigger: tool.element,
			replace: !!Q.getObject("Media.clip.episodePreviewReplaceColumn", Q.plugins)
		});
	}
}, {
	refresh: function (stream) {
		var tool = this;
		if (!Q.Streams.isStream(stream)) {
			return;
		}
		tool.stream = stream;

		// Same publishTime/insertedTime fallback Media/episode/preview.js
		// uses — publishTime is set once, on first publish, by
		// Media/dropAudio/post.php's own _Media_dropAudio_publish().
		var publishTime = stream.getAttribute("publishTime");
		var publishDate = publishTime
			? new Date(parseInt(publishTime, 10) * 1000)
			: (stream.fields && stream.fields.insertedTime
				? new Date(stream.fields.insertedTime.replace(' ', 'T') + 'Z')
				: null);

		var audioDuration = stream.getAttribute('audioDuration');
		var duration = audioDuration ? _formatDuration(audioDuration) : null;

		Q.Template.render('Media/episodeAudio/card', {
			iconURL: stream.iconUrl(400),
			title: stream.fields.title,
			duration: duration
		}, function (err, html) {
			if (err) {
				return;
			}
			tool.element.innerHTML = html;

			if (publishDate) {
				$('.Media_episodeAudio_card_date', tool.element).tool('Q/timestamp', {
					time: Math.floor(publishDate.getTime() / 1000)
				}).activate();
			}
		});

		// See Media/episode/preview.js's own identical comment: refresh()
		// re-runs on this same element on every stream update (it's wired
		// as a direct onRefresh handler), so without .off() first, each
		// re-run would stack another fastclick handler here.
		$(tool.element).off(Q.Pointer.fastclick).on(Q.Pointer.fastclick, function () {
			Q.handle(tool.state.onInvoke, tool);
		});
	}
});

Q.Template.set("Media/episodeAudio/card", `
<div class="Media_episodeAudio_card_con">
	<div class="Media_episodeAudio_card_inner">
		<div class="Media_episodeAudio_card_bg" style="background-image: url({{iconURL}});"></div>
		<div class="Media_episodeAudio_card_info">
			<div class="Media_episodeAudio_card_title">{{{title}}}</div>
			<div class="Media_episodeAudio_card_meta">
				{{#if duration}}<span class="Media_episodeAudio_card_duration">{{duration}}</span>{{/if}}
				<span class="Media_episodeAudio_card_date"></span>
			</div>
		</div>
	</div>
</div>`);

})(Q, Q.jQuery, window);
