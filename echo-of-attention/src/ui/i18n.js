const ru={continue:'ПРОДОЛЖИТЬ',newGame:'НОВАЯ ИГРА',settings:'НАСТРОЙКИ',about:'ОБ ИГРЕ',back:'НАЗАД',menu:'ГЛАВНОЕ МЕНЮ',pause:'ПАУЗА',restart:'ПЕРЕЗАПУСТИТЬ ИСПЫТАНИЕ',hub:'ВЕРНУТЬСЯ В КОМПЛЕКС',hubName:'Центральный нейронный комплекс',safe:'Безопасная зона',tagline:'Мир существует, пока ты на него смотришь',confirm:'Начать новую игру? Сюжетный прогресс будет сброшен. Настройки сохранятся.',yes:'НАЧАТЬ ЗАНОВО',cancel:'ОТМЕНА',quality:'Качество графики',LOW:'Низкое',MEDIUM:'Среднее',HIGH:'Высокое',language:'Язык',science:'Научный режим',flashes:'Уменьшение вспышек',shake:'Отключение тряски камеры',fullscreen:'ПОЛНЫЙ ЭКРАН',fullscreenError:'Полноэкранный режим недоступен в этом браузере или окне.',locked:'ЗАКРЫТ',available:'ДОСТУПЕН',restored:'ВОССТАНОВЛЕН',enter:'F — Войти',unavailable:'Не удалось загрузить испытание.',savedError:'Не удалось сохранить данные. Прогресс этой сессии остаётся в памяти.',corrupt:'Сохранение повреждено или несовместимо. Продолжение недоступно.',map:'КАРТА НЕЙРОСЕТИ',mapHint:'Tab — закрыть · Вход через порталы в комплексе',here:'ВЫ ЗДЕСЬ',checkpoint:'Контрольная точка активирована',opened:'Испытание завершено',fragment:'Фрагмент восстановлен',sync:'Ожидается финальная синхронизация',technical:'Техническая локация · сюжет не изменяется',development:'РАЗРАБОТКА',demo:'ТЕСТОВОЕ СОСТОЯНИЕ · НЕ СОХРАНЯЕТСЯ',technicalEntry:'Технические локации',preview:'Состояние порталов',real:'Реальный прогресс',partial:'INPUT восстановлен',full:'Все секторы + синхронизация',aboutText:'Вы управляете Токеном внутри повреждённой нейросети. В восьми секторах вы восстанавливаете связи и собираете фрагменты исходного сигнала.',query:'Query — направление от центра Токена к курсору.',key:'Key — направление к центру объекта. Совместимость с линзой определяет Key Match.',value:'Value — игровой отклик объекта, например появление твёрдой опоры.',self:'Self-Attention учитывает направление и расстояние. Призрачная опора материализуется при effectiveWeight > 0,5.',multi:'Multi-Head Attention представлен линзами Matter и Memory. Каждая взаимодействует со своим типом объектов.',interpretation:'Художественная и механическая интерпретация Transformer, а не полноценная реализация нейросети.',move:'Движение',jump:'Прыжок',lens:'Линза',mapShort:'Карта',
  generationText:'После финальной синхронизации открывается INFINITE CONTEXT. Генератор строит маршрут по seed и проверяет его проходимость. Сложность следующего участка зависит от предыдущих прохождений.',
  interact:'F — Взаимодействовать',
  encoderPhase:'Кодирование',
  decoderPhase:'Декодирование',
  sectorRestored:'восстановлен',
  position:'Позиция',
  velocity:'Скорость',
  grounded:'На опоре',
  yesState:'да',
  noState:'нет',
  noTargets:'Рядом нет объектов внимания',
  previewOnly:'Вход доступен в игровой кампании.'
};
const en={continue:'CONTINUE',newGame:'NEW GAME',settings:'SETTINGS',about:'ABOUT',back:'BACK',menu:'MAIN MENU',pause:'PAUSED',restart:'RESTART TRIAL',hub:'RETURN TO COMPLEX',hubName:'Central Neural Complex',safe:'Safe zone',tagline:'The world exists while you are looking at it',confirm:'Start a new game? Story progress will be reset. Settings will be kept.',yes:'START OVER',cancel:'CANCEL',quality:'Graphics quality',LOW:'Low',MEDIUM:'Medium',HIGH:'High',language:'Language',science:'Scientific mode',flashes:'Reduce flashes',shake:'Disable camera shake',fullscreen:'FULLSCREEN',fullscreenError:'Fullscreen is unavailable in this browser or window.',locked:'LOCKED',available:'AVAILABLE',restored:'RESTORED',enter:'F — Enter',unavailable:'Could not load the trial.',savedError:'Could not save data. This session’s progress remains in memory.',corrupt:'Save data is corrupt or incompatible. Continue is unavailable.',map:'NEURAL MAP',mapHint:'Tab — close · Enter through portals in the complex',here:'YOU ARE HERE',checkpoint:'Checkpoint activated',opened:'Trial complete',fragment:'Fragment restored',sync:'Final synchronization pending',technical:'Technical area · story unchanged',development:'DEVELOPMENT',demo:'TEST STATE · NOT SAVED',technicalEntry:'Technical areas',preview:'Portal preview',real:'Actual progress',partial:'INPUT restored',full:'All sectors + synchronization',aboutText:'Guide a Token through a damaged neural network. Restore connections across eight sectors to piece together the original signal.',query:'Query is the direction from the Token’s centre to the cursor.',key:'Key is the direction to an object’s centre. Lens compatibility determines Key Match.',value:'Value is the object’s response, such as a platform becoming solid.',self:'Self-Attention weighs direction and distance. A ghost platform becomes solid when effectiveWeight exceeds 0.5.',multi:'Multi-Head Attention is represented by the Matter and Memory lenses. Each interacts with its own object type.',interpretation:'An artistic and mechanical interpretation of the Transformer, not a complete neural network implementation.',move:'Move',jump:'Jump',lens:'Lens',mapShort:'Map',
  generationText:'Final synchronization unlocks INFINITE CONTEXT. A seed determines each route, which the generator checks for traversability. Previous runs guide the difficulty of the next section.',
  interact:'F — Interact',
  encoderPhase:'Encoding',
  decoderPhase:'Decoding',
  sectorRestored:'restored',
  position:'Position',
  velocity:'Velocity',
  grounded:'Grounded',
  yesState:'yes',
  noState:'no',
  noTargets:'No attention targets nearby',
  previewOnly:'Enter through the playable campaign.'
};

ru.skip='Пропустить';en.skip='Skip';
ru.sectors='СЕКТОРЫ';en.sectors='SECTORS';

ru.phaseComplete='Фаза кодирования завершена\nСектор DECODER открыт';
en.phaseComplete='ENCODER PHASE COMPLETE\nDECODER PHASE UNLOCKED';
export const strings={ru,en};
export const translate=(lang,key)=>strings[lang]?.[key]??strings.ru[key]??key;
